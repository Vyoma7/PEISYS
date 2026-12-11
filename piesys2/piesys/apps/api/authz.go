package main

import (
	"context"
	"net/http"

	"github.com/jackc/pgx/v5"
)

type ctxKey struct{}

type Principal struct{ UserID, TenantID, Role string }

var rolePerms = map[string][]string{
	"super_admin":       {"*"},
	"org_admin":         {"*"},
	"inventory_manager": {"products:read", "products:write", "stock:read", "stock:write", "warehouses:read"},
	"procurement_officer": {"products:read", "warehouses:read", "procurement:read", "procurement:write", "suppliers:read", "suppliers:write", "sales:read"},
	"sales_executive": {"products:read", "warehouses:read", "stock:read", "sales:read", "sales:write"},
	"store_manager":     {"products:read", "products:write", "stock:read", "stock:write", "warehouses:read", "warehouses:write", "procurement:read", "procurement:write", "procurement:approve", "suppliers:read", "suppliers:write", "suppliers:approve", "suppliers:admin", "sales:read", "sales:write", "sales:approve"},
	"warehouse_manager": {"products:read", "stock:read", "stock:write", "warehouses:read", "procurement:read", "suppliers:read"},
	"accountant":        {"products:read", "warehouses:read", "procurement:read", "suppliers:read", "suppliers:bank:read", "suppliers:bank:write", "sales:read"},
	"auditor":           {"products:read", "stock:read", "warehouses:read", "procurement:read", "suppliers:read", "sales:read"},
}

func can(role, perm string) bool {
	for _, p := range rolePerms[role] {
		if p == "*" || p == perm {
			return true
		}
	}
	return false
}

func who(r *http.Request) Principal { p, _ := r.Context().Value(ctxKey{}).(Principal); return p }

// auth loads the session and enforces a permission on the server. Hiding buttons in the UI is not security.
func (a *app) auth(perm string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			c, err := r.Cookie(cookieName)
			if err != nil {
				fail(w, 401, "Not signed in.")
				return
			}
			var p Principal
			err = a.db.QueryRow(r.Context(), `select u.id::text,u.tenant_id::text,u.role from sessions s join users u on u.id=s.user_id
				where s.token_hash=$1 and s.expires_at>now() and u.status='active'`, hashToken(c.Value)).Scan(&p.UserID, &p.TenantID, &p.Role)
			if err != nil {
				fail(w, 401, "Session expired.")
				return
			}
			if !can(p.Role, perm) {
				a.audit(r.Context(), &p.TenantID, &p.UserID, "access.denied", "permission", perm, nil, ip(r))
				fail(w, 403, "You don't have permission to do that.")
				return
			}
			next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), ctxKey{}, p)))
		})
	}
}

// tx runs fn in a transaction scoped to one tenant (row-level security reads app.tenant_id).
func (a *app) tx(ctx context.Context, tenant string, fn func(pgx.Tx) error) error {
	t, err := a.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer t.Rollback(ctx)
	if _, err := t.Exec(ctx, `select set_config('app.tenant_id',$1,true)`, tenant); err != nil {
		return err
	}
	if err := fn(t); err != nil {
		return err
	}
	return t.Commit(ctx)
}
