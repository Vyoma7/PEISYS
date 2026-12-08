package main

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

func pgCode(err error) string {
	var e *pgconn.PgError
	if errors.As(err, &e) {
		return e.Code
	}
	return ""
}

var likeEsc = strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`)

func paging(r *http.Request) (q, pat string, limit, off int) {
	q = strings.TrimSpace(r.URL.Query().Get("q"))
	p, _ := strconv.Atoi(r.URL.Query().Get("page"))
	if p < 1 {
		p = 1
	}
	n, _ := strconv.Atoi(r.URL.Query().Get("size"))
	if n < 1 {
		n = 25
	}
	if n > 100 {
		n = 100
	}
	return q, "%" + likeEsc.Replace(q) + "%", n, (p - 1) * n
}

type Product struct {
	ID       string  `json:"id"`
	SKU      string  `json:"sku"`
	Name     string  `json:"name"`
	Barcode  string  `json:"barcode"`
	Category string  `json:"category"`
	HSN      string  `json:"hsn"`
	GST      float64 `json:"gst_rate"`
	Unit     string  `json:"unit"`
	Cost     int64   `json:"cost_paise"`
	Price    int64   `json:"price_paise"`
	Reorder  float64 `json:"reorder_level"`
	Status   string  `json:"status"`
	OnHand   float64 `json:"on_hand"`
}

func (a *app) listProducts(w http.ResponseWriter, r *http.Request) {
	p := who(r)
	q, pat, limit, off := paging(r)
	order := map[string]string{"name": "p.name", "sku": "p.sku", "created": "p.created_at desc"}[r.URL.Query().Get("sort")]
	if order == "" {
		order = "p.name"
	}
	items, total := []Product{}, 0
	err := a.tx(r.Context(), p.TenantID, func(tx pgx.Tx) error {
		rows, err := tx.Query(r.Context(), `select p.id::text,p.sku,p.name,coalesce(p.barcode,''),coalesce(p.category,''),coalesce(p.hsn,''),p.gst_rate::float8,p.unit,
			p.cost_paise,p.price_paise,p.reorder_level::float8,p.status,
			coalesce((select sum(s.qty) from stock_levels s where s.product_id=p.id and s.tenant_id=p.tenant_id),0)::float8, count(*) over()
			from products p where p.tenant_id=$1::uuid and ($2='' or p.name ilike $3 or p.sku ilike $3 or coalesce(p.barcode,'') ilike $3)
			order by `+order+` limit $4 offset $5`, p.TenantID, q, pat, limit, off)
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var x Product
			if err := rows.Scan(&x.ID, &x.SKU, &x.Name, &x.Barcode, &x.Category, &x.HSN, &x.GST, &x.Unit, &x.Cost, &x.Price, &x.Reorder, &x.Status, &x.OnHand, &total); err != nil {
				return err
			}
			items = append(items, x)
		}
		return rows.Err()
	})
	if err != nil {
		fail(w, 500, "Couldn't load products.")
		return
	}
	reply(w, 200, map[string]any{"items": items, "total": total})
}

func (a *app) createProduct(w http.ResponseWriter, r *http.Request) {
	p := who(r)
	var in struct {
		SKU, Name, Barcode, Category, HSN, Unit string
		GST, Reorder                            float64
		Cost                                    int64 `json:"cost_paise"`
		Price                                   int64 `json:"price_paise"`
	}
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192))
	var raw struct {
		SKU      string  `json:"sku"`
		Name     string  `json:"name"`
		Barcode  string  `json:"barcode"`
		Category string  `json:"category"`
		HSN      string  `json:"hsn"`
		Unit     string  `json:"unit"`
		GST      float64 `json:"gst_rate"`
		Reorder  float64 `json:"reorder_level"`
		Cost     int64   `json:"cost_paise"`
		Price    int64   `json:"price_paise"`
	}
	if dec.Decode(&raw) != nil {
		fail(w, 400, "Invalid request.")
		return
	}
	in.SKU, in.Name, in.Barcode, in.Category, in.HSN, in.Unit = strings.TrimSpace(raw.SKU), strings.TrimSpace(raw.Name), strings.TrimSpace(raw.Barcode), strings.TrimSpace(raw.Category), strings.TrimSpace(raw.HSN), strings.TrimSpace(raw.Unit)
	in.GST, in.Reorder, in.Cost, in.Price = raw.GST, raw.Reorder, raw.Cost, raw.Price
	switch {
	case in.SKU == "" || len(in.SKU) > 64:
		fail(w, 422, "SKU is required (up to 64 characters).")
		return
	case in.Name == "" || len(in.Name) > 200:
		fail(w, 422, "Name is required (up to 200 characters).")
		return
	case in.GST < 0 || in.GST > 100:
		fail(w, 422, "GST rate must be between 0 and 100.")
		return
	case in.Cost < 0 || in.Price < 0 || in.Reorder < 0:
		fail(w, 422, "Prices and reorder level can't be negative.")
		return
	}
	if in.Unit == "" {
		in.Unit = "pcs"
	}
	var id string
	err := a.tx(r.Context(), p.TenantID, func(tx pgx.Tx) error {
		return tx.QueryRow(r.Context(), `insert into products (tenant_id,sku,name,barcode,category,hsn,gst_rate,unit,cost_paise,price_paise,reorder_level)
			values ($1::uuid,$2,$3,nullif($4,''),nullif($5,''),nullif($6,''),$7::numeric,$8,$9,$10,$11::numeric) returning id::text`,
			p.TenantID, in.SKU, in.Name, in.Barcode, in.Category, in.HSN, strconv.FormatFloat(in.GST, 'f', 2, 64), in.Unit, in.Cost, in.Price, strconv.FormatFloat(in.Reorder, 'f', 3, 64)).Scan(&id)
	})
	if pgCode(err) == "23505" {
		fail(w, 409, "A product with this SKU or barcode already exists.")
		return
	}
	if err != nil {
		fail(w, 500, "Couldn't save the product.")
		return
	}
	a.audit(r.Context(), &p.TenantID, &p.UserID, "product.created", "product", id, map[string]any{"sku": in.SKU, "name": in.Name}, ip(r))
	reply(w, 201, map[string]string{"id": id})
}

func (a *app) listWarehouses(w http.ResponseWriter, r *http.Request) {
	p := who(r)
	type W struct {
		ID     string `json:"id"`
		Code   string `json:"code"`
		Name   string `json:"name"`
		Active bool   `json:"active"`
	}
	out := []W{}
	err := a.tx(r.Context(), p.TenantID, func(tx pgx.Tx) error {
		rows, err := tx.Query(r.Context(), `select id::text,code,name,active from warehouses where tenant_id=$1::uuid order by name`, p.TenantID)
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var x W
			if err := rows.Scan(&x.ID, &x.Code, &x.Name, &x.Active); err != nil {
				return err
			}
			out = append(out, x)
		}
		return rows.Err()
	})
	if err != nil {
		fail(w, 500, "Couldn't load warehouses.")
		return
	}
	reply(w, 200, map[string]any{"items": out})
}

func (a *app) createWarehouse(w http.ResponseWriter, r *http.Request) {
	p := who(r)
	var in struct{ Code, Name string }
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 2048)).Decode(&in) != nil || strings.TrimSpace(in.Code) == "" || strings.TrimSpace(in.Name) == "" {
		fail(w, 422, "Warehouse code and name are required.")
		return
	}
	var id string
	err := a.tx(r.Context(), p.TenantID, func(tx pgx.Tx) error {
		return tx.QueryRow(r.Context(), `insert into warehouses (tenant_id,code,name) values ($1::uuid,upper($2),$3) returning id::text`, p.TenantID, strings.TrimSpace(in.Code), strings.TrimSpace(in.Name)).Scan(&id)
	})
	if pgCode(err) == "23505" {
		fail(w, 409, "A warehouse with this code already exists.")
		return
	}
	if err != nil {
		fail(w, 500, "Couldn't save the warehouse.")
		return
	}
	a.audit(r.Context(), &p.TenantID, &p.UserID, "warehouse.created", "warehouse", id, in, ip(r))
	reply(w, 201, map[string]string{"id": id})
}
