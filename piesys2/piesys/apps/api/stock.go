package main

import (
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5"
)

var errNotFound = errors.New("not found")

func (a *app) listStock(w http.ResponseWriter, r *http.Request) {
	p := who(r)
	q, pat, limit, off := paging(r)
	type S struct {
		ProductID   string  `json:"product_id"`
		SKU         string  `json:"sku"`
		Name        string  `json:"name"`
		WarehouseID string  `json:"warehouse_id"`
		Warehouse   string  `json:"warehouse"`
		Qty         float64 `json:"qty"`
		Reorder     float64 `json:"reorder_level"`
	}
	items, total := []S{}, 0
	err := a.tx(r.Context(), p.TenantID, func(tx pgx.Tx) error {
		rows, err := tx.Query(r.Context(), `select p.id::text,p.sku,p.name,w.id::text,w.name,s.qty::float8,p.reorder_level::float8,count(*) over()
			from stock_levels s join products p on p.id=s.product_id join warehouses w on w.id=s.warehouse_id
			where s.tenant_id=$1::uuid and ($2='' or p.name ilike $3 or p.sku ilike $3) order by p.name,w.name limit $4 offset $5`, p.TenantID, q, pat, limit, off)
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var x S
			if err := rows.Scan(&x.ProductID, &x.SKU, &x.Name, &x.WarehouseID, &x.Warehouse, &x.Qty, &x.Reorder, &total); err != nil {
				return err
			}
			items = append(items, x)
		}
		return rows.Err()
	})
	if err != nil {
		fail(w, 500, "Couldn't load stock.")
		return
	}
	reply(w, 200, map[string]any{"items": items, "total": total})
}

// move records an immutable ledger entry and updates the level in one transaction.
func (a *app) move(w http.ResponseWriter, r *http.Request) {
	p := who(r)
	var in struct {
		ProductID   string  `json:"product_id"`
		WarehouseID string  `json:"warehouse_id"`
		Kind        string  `json:"kind"`
		Qty         float64 `json:"qty"`
		Reason      string  `json:"reason"`
		Key         string  `json:"idempotency_key"`
	}
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&in) != nil {
		fail(w, 400, "Invalid request.")
		return
	}
	delta := math.Round(in.Qty*1000) / 1000
	switch in.Kind {
	case "inward":
		if delta <= 0 {
			fail(w, 422, "Quantity must be greater than zero.")
			return
		}
	case "outward":
		if delta <= 0 {
			fail(w, 422, "Quantity must be greater than zero.")
			return
		}
		delta = -delta
	case "adjustment":
		if delta == 0 {
			fail(w, 422, "Adjustment can't be zero.")
			return
		}
	default:
		fail(w, 422, "Choose inward, outward or adjustment.")
		return
	}
	in.Reason = strings.TrimSpace(in.Reason)
	if len(in.Reason) < 3 || math.Abs(delta) > 1e9 {
		fail(w, 422, "Give a reason (at least 3 characters) and a sensible quantity.")
		return
	}
	d := strconv.FormatFloat(delta, 'f', 3, 64)
	var qty float64
	replay := false
	err := a.tx(r.Context(), p.TenantID, func(tx pgx.Tx) error {
		var one int
		if err := tx.QueryRow(r.Context(), `select 1 from products p join warehouses w on w.tenant_id=p.tenant_id where p.id=$1::uuid and w.id=$2::uuid and p.tenant_id=$3::uuid`,
			in.ProductID, in.WarehouseID, p.TenantID).Scan(&one); err != nil {
			return errNotFound
		}
		if in.Key != "" {
			var seen int
			if tx.QueryRow(r.Context(), `select 1 from stock_movements where tenant_id=$1::uuid and idempotency_key=$2`, p.TenantID, in.Key).Scan(&seen) == nil {
				replay = true
				return tx.QueryRow(r.Context(), `select coalesce((select qty::float8 from stock_levels where tenant_id=$1::uuid and product_id=$2::uuid and warehouse_id=$3::uuid),0)`, p.TenantID, in.ProductID, in.WarehouseID).Scan(&qty)
			}
		}
		if _, err := tx.Exec(r.Context(), `insert into stock_movements (tenant_id,product_id,warehouse_id,qty_delta,kind,reason,actor_id,idempotency_key)
			values ($1::uuid,$2::uuid,$3::uuid,$4::numeric,$5,$6,$7::uuid,nullif($8,''))`, p.TenantID, in.ProductID, in.WarehouseID, d, in.Kind, in.Reason, p.UserID, in.Key); err != nil {
			return err
		}
		if _, err := tx.Exec(r.Context(), `insert into stock_levels (tenant_id,product_id,warehouse_id,qty) values ($1::uuid,$2::uuid,$3::uuid,0) on conflict do nothing`, p.TenantID, in.ProductID, in.WarehouseID); err != nil {
			return err
		}
		return tx.QueryRow(r.Context(), `update stock_levels set qty=qty+$4::numeric where tenant_id=$1::uuid and product_id=$2::uuid and warehouse_id=$3::uuid returning qty::float8`,
			p.TenantID, in.ProductID, in.WarehouseID, d).Scan(&qty)
	})
	switch {
	case errors.Is(err, errNotFound):
		fail(w, 404, "Product or warehouse not found.")
	case pgCode(err) == "23514":
		fail(w, 409, "Not enough stock for that movement.")
	case pgCode(err) == "23505":
		fail(w, 409, "That request is already being processed.")
	case err != nil:
		fail(w, 500, "Couldn't record the movement.")
	default:
		if !replay {
			a.audit(r.Context(), &p.TenantID, &p.UserID, "stock.moved", "product", in.ProductID, map[string]any{"kind": in.Kind, "delta": delta, "warehouse": in.WarehouseID, "reason": in.Reason}, ip(r))
		}
		reply(w, 201, map[string]any{"qty_on_hand": qty, "replayed": replay})
	}
}
