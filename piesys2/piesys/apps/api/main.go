package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"embed"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"
	"github.com/pressly/goose/v3"
	"golang.org/x/crypto/argon2"
)

//go:embed migrations/*.sql
var migrations embed.FS

const cookieName = "piesys_session"

type app struct {
	db     *pgxpool.Pool
	secure bool
	dummy  string
}

func b64(b []byte) string { return base64.RawStdEncoding.EncodeToString(b) }

func hashPW(pw string) string {
	salt := make([]byte, 16)
	rand.Read(salt)
	return fmt.Sprintf("$argon2id$v=19$m=65536,t=3,p=2$%s$%s", b64(salt), b64(argon2.IDKey([]byte(pw), salt, 3, 64*1024, 2, 32)))
}

func checkPW(pw, enc string) bool {
	p := strings.Split(enc, "$")
	if len(p) != 6 {
		return false
	}
	salt, e1 := base64.RawStdEncoding.DecodeString(p[4])
	want, e2 := base64.RawStdEncoding.DecodeString(p[5])
	if e1 != nil || e2 != nil {
		return false
	}
	return subtle.ConstantTimeCompare(argon2.IDKey([]byte(pw), salt, 3, 64*1024, 2, uint32(len(want))), want) == 1
}

func reply(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, code int, msg string) { reply(w, code, map[string]string{"error": msg}) }

func ip(r *http.Request) string { return strings.TrimSpace(strings.Split(r.Header.Get("X-Forwarded-For"), ",")[0]) }

func (a *app) audit(ctx context.Context, tenant, actor *string, action, entity, entityID string, after any, ipAddr string) {
	j, _ := json.Marshal(after)
	if _, err := a.db.Exec(ctx, `insert into audit_log (tenant_id,actor_id,action,entity,entity_id,after,ip) values ($1::uuid,$2::uuid,$3,$4,$5,$6,$7)`,
		tenant, actor, action, entity, entityID, j, ipAddr); err != nil {
		slog.Error("audit write failed", "err", err)
	}
}

func hashToken(t string) []byte { h := sha256.Sum256([]byte(t)); return h[:] }

func (a *app) login(w http.ResponseWriter, r *http.Request) {
	var in struct{ Email, Password string }
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&in) != nil {
		fail(w, 400, "Invalid request.")
		return
	}
	email := strings.ToLower(strings.TrimSpace(in.Email))
	var id, tid, hash, status string
	err := a.db.QueryRow(r.Context(), `select id::text, tenant_id::text, password_hash, status from users where lower(email)=$1`, email).Scan(&id, &tid, &hash, &status)
	if err != nil {
		checkPW(in.Password, a.dummy) // keep timing similar for unknown emails
		a.audit(r.Context(), nil, nil, "login.failed", "user", email, nil, ip(r))
		fail(w, 401, "Email or password is incorrect.")
		return
	}
	if !checkPW(in.Password, hash) {
		a.audit(r.Context(), &tid, &id, "login.failed", "user", id, nil, ip(r))
		fail(w, 401, "Email or password is incorrect.")
		return
	}
	if status != "active" {
		fail(w, 403, "Your account is awaiting approval.")
		return
	}
	raw := make([]byte, 32)
	rand.Read(raw)
	tok := base64.RawURLEncoding.EncodeToString(raw)
	exp := time.Now().Add(8 * time.Hour)
	if _, err := a.db.Exec(r.Context(), `insert into sessions (user_id,token_hash,expires_at) values ($1::uuid,$2,$3)`, id, hashToken(tok), exp); err != nil {
		fail(w, 500, "Couldn't sign you in. Try again.")
		return
	}
	http.SetCookie(w, &http.Cookie{Name: cookieName, Value: tok, Path: "/", Expires: exp, HttpOnly: true, Secure: a.secure, SameSite: http.SameSiteLaxMode})
	a.audit(r.Context(), &tid, &id, "login.success", "user", id, nil, ip(r))
	reply(w, 200, map[string]bool{"ok": true})
}

func (a *app) logout(w http.ResponseWriter, r *http.Request) {
	if c, err := r.Cookie(cookieName); err == nil {
		a.db.Exec(r.Context(), `delete from sessions where token_hash=$1`, hashToken(c.Value))
	}
	http.SetCookie(w, &http.Cookie{Name: cookieName, Path: "/", MaxAge: -1, HttpOnly: true})
	reply(w, 200, map[string]bool{"ok": true})
}

func (a *app) me(w http.ResponseWriter, r *http.Request) {
	c, err := r.Cookie(cookieName)
	if err != nil {
		fail(w, 401, "Not signed in.")
		return
	}
	var u struct {
		ID    string   `json:"id"`
		Name  string   `json:"name"`
		Email string   `json:"email"`
		Role  string   `json:"role"`
		Org   string   `json:"org"`
		Apps  []string `json:"apps"`
	}
	err = a.db.QueryRow(r.Context(), `select u.id::text,u.name,u.email,u.role,t.name,u.apps from sessions s join users u on u.id=s.user_id join tenants t on t.id=u.tenant_id
		where s.token_hash=$1 and s.expires_at>now() and u.status='active'`, hashToken(c.Value)).Scan(&u.ID, &u.Name, &u.Email, &u.Role, &u.Org, &u.Apps)
	if err != nil {
		fail(w, 401, "Session expired.")
		return
	}
	reply(w, 200, u)
}

func (a *app) signup(w http.ResponseWriter, r *http.Request) {
	var in struct{ Name, Org, Email, Password string }
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&in) != nil {
		fail(w, 400, "Invalid request.")
		return
	}
	email := strings.ToLower(strings.TrimSpace(in.Email))
	if !strings.Contains(email, "@") || strings.TrimSpace(in.Name) == "" || strings.TrimSpace(in.Org) == "" {
		fail(w, 422, "Enter your name, organization and a valid email.")
		return
	}
	if len(in.Password) < 10 {
		fail(w, 422, "Use at least 10 characters for your password.")
		return
	}
	tx, err := a.db.Begin(r.Context())
	if err != nil {
		fail(w, 500, "Something went wrong. Try again.")
		return
	}
	defer tx.Rollback(r.Context())
	var tid, uid string
	if err = tx.QueryRow(r.Context(), `insert into tenants (name) values ($1) returning id::text`, strings.TrimSpace(in.Org)).Scan(&tid); err == nil {
		err = tx.QueryRow(r.Context(), `insert into users (tenant_id,email,name,password_hash,role,apps,status) values ($1::uuid,$2,$3,$4,'org_admin','{store}','pending') returning id::text`,
			tid, email, strings.TrimSpace(in.Name), hashPW(in.Password)).Scan(&uid)
	}
	var pg *pgconn.PgError
	if errors.As(err, &pg) && pg.Code == "23505" {
		fail(w, 409, "An account with this email already exists.")
		return
	}
	if err != nil || tx.Commit(r.Context()) != nil {
		fail(w, 500, "Something went wrong. Try again.")
		return
	}
	a.audit(r.Context(), &tid, &uid, "signup.requested", "user", uid, map[string]string{"email": email}, ip(r))
	reply(w, 201, map[string]string{"message": "Request received. A super administrator will approve your account."})
}

func (a *app) seed(ctx context.Context) {
	email, pw := os.Getenv("SEED_ADMIN_EMAIL"), os.Getenv("SEED_ADMIN_PASSWORD")
	var n int
	a.db.QueryRow(ctx, `select count(*) from users`).Scan(&n)
	if email == "" || pw == "" || n > 0 {
		return
	}
	var tid string
	a.db.QueryRow(ctx, `insert into tenants (name) values ('PIESYS Retail Pvt Ltd') returning id::text`).Scan(&tid)
	a.db.Exec(ctx, `insert into users (tenant_id,email,name,password_hash,role,apps,status) values ($1::uuid,$2,'Aarav Mehta',$3,'super_admin','{*}','active')`, tid, strings.ToLower(email), hashPW(pw))
	slog.Info("seeded super admin", "email", email)
}

func main() {
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		slog.Error("db", "err", err)
		os.Exit(1)
	}
	goose.SetBaseFS(migrations)
	goose.SetDialect("postgres")
	if err := goose.Up(stdlib.OpenDBFromPool(pool), "migrations"); err != nil {
		slog.Error("migrate", "err", err)
		os.Exit(1)
	}
	a := &app{db: pool, secure: os.Getenv("COOKIE_SECURE") == "true", dummy: hashPW("dummy-password")}
	a.seed(ctx)
	a.seedDemo(ctx)
	r := chi.NewRouter()
	r.Use(middleware.RequestID, middleware.RealIP, middleware.Recoverer, middleware.Timeout(15*time.Second))
	r.Get("/healthz", func(w http.ResponseWriter, _ *http.Request) { w.Write([]byte("ok")) })
	r.Route("/v1/auth", func(r chi.Router) {
		r.Post("/login", a.login)
		r.Post("/logout", a.logout)
		r.Post("/signup", a.signup)
		r.Get("/me", a.me)
	})
	r.With(a.auth("products:read")).Get("/v1/products", a.listProducts)
	r.With(a.auth("products:write")).Post("/v1/products", a.createProduct)
	r.With(a.auth("warehouses:read")).Get("/v1/warehouses", a.listWarehouses)
	r.With(a.auth("warehouses:write")).Post("/v1/warehouses", a.createWarehouse)
	r.With(a.auth("stock:read")).Get("/v1/stock", a.listStock)
	r.With(a.auth("stock:write")).Post("/v1/stock/movements", a.move)
	r.With(a.auth("suppliers:read")).Get("/v1/suppliers/dashboard", a.supplierDashboard)
	r.With(a.auth("suppliers:read")).Get("/v1/supplier-categories", a.listSupplierCategories)
	r.With(a.auth("suppliers:write")).Post("/v1/supplier-categories", a.createSupplierCategory)
	r.With(a.auth("suppliers:read")).Get("/v1/suppliers", a.listSupplierMaster)
	r.With(a.auth("suppliers:write")).Post("/v1/suppliers", a.createSupplierMaster)
	r.With(a.auth("suppliers:read")).Get("/v1/suppliers/{id}", a.getSupplierMaster)
	r.With(a.auth("suppliers:write")).Put("/v1/suppliers/{id}", a.updateSupplierMaster)
	r.With(a.auth("suppliers:write")).Post("/v1/suppliers/{id}/submit", a.submitSupplier)
	r.With(a.auth("suppliers:bank:write")).Post("/v1/suppliers/{id}/bank-accounts", a.addSupplierBankAccount)
	r.With(a.auth("suppliers:approve")).Post("/v1/suppliers/{id}/approve", a.approveSupplier)
	r.With(a.auth("suppliers:approve")).Post("/v1/suppliers/{id}/reject", a.rejectSupplier)
	r.With(a.auth("suppliers:admin")).Put("/v1/suppliers/{id}/status", a.changeSupplierStatus)
	r.With(a.auth("sales:read")).Get("/v1/customers", a.listCustomers)
	r.With(a.auth("sales:write")).Post("/v1/customers", a.createCustomer)
	r.With(a.auth("sales:read")).Get("/v1/sales/summary", a.salesDashboard)
	r.With(a.auth("sales:read")).Get("/v1/sales/quotations", a.listSalesQuotations)
	r.With(a.auth("sales:write")).Post("/v1/sales/quotations", a.createSalesQuotation)
	r.With(a.auth("sales:write")).Post("/v1/sales/quotations/{id}/transition", a.transitionSalesQuotation)
	r.With(a.auth("sales:write")).Post("/v1/sales/quotations/{id}/convert", a.convertSalesQuotation)
	r.With(a.auth("sales:read")).Get("/v1/sales/orders", a.listSalesOrders)
	r.With(a.auth("sales:read")).Get("/v1/sales/orders/{id}", a.getSalesOrder)
	r.With(a.auth("sales:write")).Post("/v1/sales/orders", a.createSalesOrder)
	r.With(a.auth("sales:write")).Post("/v1/sales/orders/{id}/transition", a.transitionSalesOrder)
	r.With(a.auth("sales:read")).Get("/v1/sales/deliveries", a.listSalesDeliveries)
	r.With(a.auth("sales:write")).Post("/v1/sales/deliveries", a.createSalesDelivery)
	r.With(a.auth("sales:approve")).Post("/v1/sales/deliveries/{id}/dispatch", a.dispatchSalesDelivery)
	r.With(a.auth("sales:read")).Get("/v1/sales/invoices", a.listSalesInvoices)
	r.With(a.auth("sales:write")).Post("/v1/sales/invoices", a.createSalesInvoice)
	r.With(a.auth("sales:approve")).Post("/v1/sales/invoices/{id}/issue", a.issueSalesInvoice)
	r.With(a.auth("sales:read")).Get("/v1/sales/returns", a.listSalesReturns)
	r.With(a.auth("sales:write")).Post("/v1/sales/returns", a.createSalesReturn)
	r.With(a.auth("sales:approve")).Post("/v1/sales/returns/{id}/approve", a.approveSalesReturn)
	r.With(a.auth("sales:approve")).Post("/v1/sales/returns/{id}/receive", a.receiveSalesReturn)
	r.With(a.auth("sales:read")).Get("/v1/sales/credit-notes", a.listSalesCreditNotes)
	r.With(a.auth("sales:write")).Post("/v1/sales/credit-notes", a.createSalesCreditNote)
	r.With(a.auth("sales:approve")).Post("/v1/sales/credit-notes/{id}/issue", a.issueSalesCreditNote)
	r.With(a.auth("sales:read")).Get("/v1/sales/receivables", a.listReceivables)
	r.With(a.auth("sales:read")).Get("/v1/sales/payments", a.listCustomerPayments)
	r.With(a.auth("sales:write")).Post("/v1/sales/payments", a.createCustomerPayment)
	r.With(a.auth("sales:read")).Get("/v1/sales/leads", a.listSalesLeads)
	r.With(a.auth("sales:write")).Post("/v1/sales/leads", a.createSalesLead)
	r.With(a.auth("sales:write")).Post("/v1/sales/leads/{id}/transition", a.transitionSalesLead)
	r.With(a.auth("sales:write")).Post("/v1/sales/leads/{id}/activity", a.addSalesLeadActivity)
	r.With(a.auth("sales:write")).Post("/v1/sales/leads/{id}/convert", a.convertSalesLead)
	r.With(a.auth("sales:read")).Get("/v1/sales/tax-codes", a.listSalesTaxCodes)
	r.With(a.auth("sales:write")).Post("/v1/sales/tax-codes", a.createSalesTaxCode)
	r.With(a.auth("sales:read")).Get("/v1/sales/reports", a.salesReports)
	r.With(a.auth("sales:read")).Get("/v1/sales/recurring-invoices", a.listRecurringInvoices)
	r.With(a.auth("sales:write")).Post("/v1/sales/recurring-invoices", a.createRecurringInvoice)
	r.With(a.auth("sales:write")).Post("/v1/sales/recurring-invoices/{id}/generate", a.generateRecurringInvoice)
	r.With(a.auth("sales:write")).Post("/v1/sales/recurring-invoices/{id}/toggle", a.toggleRecurringInvoice)
	r.With(a.auth("procurement:read")).Get("/v1/purchase-orders", a.listPurchaseOrders)
	r.With(a.auth("procurement:read")).Get("/v1/purchase-orders/summary", a.purchaseOrderSummary)
	r.With(a.auth("procurement:write")).Post("/v1/purchase-orders", a.createPurchaseOrder)
	r.With(a.auth("procurement:write")).Put("/v1/purchase-orders/{id}", a.updatePurchaseOrder)
	r.With(a.auth("procurement:read")).Get("/v1/purchase-orders/{id}", a.getPurchaseOrder)
	r.With(a.auth("procurement:write")).Post("/v1/purchase-orders/{id}/submit", a.submitPurchaseOrder)
	r.With(a.auth("procurement:approve")).Post("/v1/purchase-orders/{id}/approve", a.approvePurchaseOrder)
	r.With(a.auth("procurement:approve")).Post("/v1/purchase-orders/{id}/reject", a.rejectPurchaseOrder)
	r.With(a.auth("procurement:write")).Post("/v1/purchase-orders/{id}/send", a.sendPurchaseOrder)
	addr := os.Getenv("ADDR")
	if addr == "" {
		addr = ":8080"
	}
	slog.Info("api listening", "addr", addr)
	http.ListenAndServe(addr, r)
}
