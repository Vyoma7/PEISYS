-- +goose Up
create table warehouses (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id),
  code text not null, name text not null, active boolean not null default true, created_at timestamptz not null default now(),
  unique (tenant_id, code));
create table products (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id),
  sku text not null, name text not null, barcode text, category text, hsn text,
  gst_rate numeric(5,2) not null default 0 check (gst_rate between 0 and 100),
  unit text not null default 'pcs',
  cost_paise bigint not null default 0 check (cost_paise >= 0), price_paise bigint not null default 0 check (price_paise >= 0),
  reorder_level numeric(14,3) not null default 0 check (reorder_level >= 0),
  status text not null default 'active' check (status in ('draft','active','discontinued','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (tenant_id, sku));
create unique index products_barcode_uq on products (tenant_id, barcode) where barcode is not null;
create table stock_levels (
  tenant_id uuid not null references tenants(id), product_id uuid not null references products(id), warehouse_id uuid not null references warehouses(id),
  qty numeric(14,3) not null default 0 check (qty >= 0), primary key (tenant_id, product_id, warehouse_id));
create table stock_movements (
  id bigserial primary key, tenant_id uuid not null references tenants(id), product_id uuid not null references products(id), warehouse_id uuid not null references warehouses(id),
  qty_delta numeric(14,3) not null check (qty_delta <> 0), kind text not null check (kind in ('inward','outward','adjustment')),
  reason text not null, ref_type text, ref_id text, actor_id uuid not null references users(id), idempotency_key text, created_at timestamptz not null default now());
create unique index stock_mv_idem on stock_movements (tenant_id, idempotency_key) where idempotency_key is not null;
create index stock_mv_product on stock_movements (tenant_id, product_id, created_at desc);
-- +goose StatementBegin
create function ledger_immutable() returns trigger as $$ begin raise exception 'stock_movements is append-only: post a reversing movement instead'; end $$ language plpgsql;
-- +goose StatementEnd
create trigger stock_mv_no_change before update or delete on stock_movements for each row execute function ledger_immutable();
-- Row-level security. NOTE: superusers bypass RLS; run the API as a non-superuser role in production.
alter table warehouses enable row level security; alter table warehouses force row level security;
alter table products enable row level security; alter table products force row level security;
alter table stock_levels enable row level security; alter table stock_levels force row level security;
alter table stock_movements enable row level security; alter table stock_movements force row level security;
create policy tenant_iso on warehouses using (tenant_id = current_setting('app.tenant_id', true)::uuid) with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
create policy tenant_iso on products using (tenant_id = current_setting('app.tenant_id', true)::uuid) with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
create policy tenant_iso on stock_levels using (tenant_id = current_setting('app.tenant_id', true)::uuid) with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
create policy tenant_iso on stock_movements using (tenant_id = current_setting('app.tenant_id', true)::uuid) with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
-- +goose Down
drop table stock_movements, stock_levels, products, warehouses; drop function ledger_immutable();
