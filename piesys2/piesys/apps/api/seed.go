package main

import (
	"context"
	"log/slog"
	"os"
	"strings"

	"github.com/jackc/pgx/v5"
)

// seedDemo adds sample warehouses, products and opening stock (through the real ledger) when SEED_DEMO_DATA=true and the tenant has no products.
func (a *app) seedDemo(ctx context.Context) {
	email := strings.ToLower(os.Getenv("SEED_ADMIN_EMAIL"))
	if os.Getenv("SEED_DEMO_DATA") != "true" || email == "" {
		return
	}
	var tid, uid string
	if a.db.QueryRow(ctx, `select tenant_id::text,id::text from users where lower(email)=$1`, email).Scan(&tid, &uid) != nil {
		return
	}
	type st struct {
		wh string
		q  float64
	}
	type P struct {
		sku, name, cat, hsn string
		gst                 string
		cost, price         int64
		reorder             string
		stock               []st
		sold                float64
	}
	ps := []P{
		{"AMU-BTR-500", "Amul Butter 500g", "Dairy", "0405", "12", 25500, 28000, "60", []st{{"BLR-DC", 24}}, 0},
		{"TAT-SLT-1K", "Tata Salt 1kg", "Grocery", "2501", "0", 2200, 2800, "120", []st{{"BLR-DC", 41}}, 0},
		{"SRF-EXL-2K", "Surf Excel 2kg", "Household", "3402", "18", 41000, 46500, "30", []st{{"HSR-HB", 8}}, 0},
		{"AAS-ATA-10", "Aashirvaad Atta 10kg", "Grocery", "1101", "5", 39500, 44500, "40", []st{{"BLR-DC", 310}, {"MYS-ST", 90}}, 0},
		{"PRL-G-800", "Parle-G 800g", "Snacks", "1905", "18", 5800, 7000, "50", []st{{"HSR-HB", 30}}, 30},
		{"MAG-NDL-6", "Maggi Noodles 6-pack", "Snacks", "1902", "12", 6200, 8400, "40", []st{{"BLR-DC", 150}}, 0},
		{"FOR-OIL-1L", "Fortune Sunflower Oil 1L", "Grocery", "1512", "5", 12400, 14500, "60", []st{{"MYS-ST", 95}}, 0},
		{"RLB-TEA-500", "Red Label Tea 500g", "Beverages", "0902", "5", 21000, 24000, "25", []st{{"HSR-HB", 18}}, 0},
	}
	err := a.tx(ctx, tid, func(tx pgx.Tx) error {
		var n int
		tx.QueryRow(ctx, `select count(*) from products where tenant_id=$1::uuid`, tid).Scan(&n)
		if n > 0 {
			return nil
		}
		wh := map[string]string{}
		for _, w := range [][2]string{{"BLR-DC", "Bengaluru DC"}, {"HSR-HB", "Hosur Hub"}, {"MYS-ST", "Mysuru Store"}} {
			var id string
			if err := tx.QueryRow(ctx, `insert into warehouses (tenant_id,code,name) values ($1::uuid,$2,$3) on conflict (tenant_id,code) do update set name=excluded.name returning id::text`, tid, w[0], w[1]).Scan(&id); err != nil {
				return err
			}
			wh[w[0]] = id
		}
		move := func(pid, wid, kind string, q float64, reason string) error {
			d := q
			if kind == "outward" {
				d = -q
			}
			if _, err := tx.Exec(ctx, `insert into stock_movements (tenant_id,product_id,warehouse_id,qty_delta,kind,reason,actor_id) values ($1::uuid,$2::uuid,$3::uuid,$4,$5,$6,$7::uuid)`, tid, pid, wid, d, kind, reason, uid); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `insert into stock_levels (tenant_id,product_id,warehouse_id,qty) values ($1::uuid,$2::uuid,$3::uuid,$4) on conflict (tenant_id,product_id,warehouse_id) do update set qty=stock_levels.qty+$4`, tid, pid, wid, d); err != nil {
				return err
			}
			return nil
		}
		for _, p := range ps {
			var pid string
			if err := tx.QueryRow(ctx, `insert into products (tenant_id,sku,name,category,hsn,gst_rate,cost_paise,price_paise,reorder_level) values ($1::uuid,$2,$3,$4,$5,$6::numeric,$7,$8,$9::numeric) returning id::text`,
				tid, p.sku, p.name, p.cat, p.hsn, p.gst, p.cost, p.price, p.reorder).Scan(&pid); err != nil {
				return err
			}
			for _, s := range p.stock {
				if err := move(pid, wh[s.wh], "inward", s.q, "Opening stock (demo data)"); err != nil {
					return err
				}
			}
			if p.sold > 0 {
				if err := move(pid, wh[p.stock[0].wh], "outward", p.sold, "Sold out (demo data)"); err != nil {
					return err
				}
			}
		}
		slog.Info("seeded demo products")
		return nil
	})
	if err != nil {
		slog.Error("demo seed failed", "err", err)
	}
}
