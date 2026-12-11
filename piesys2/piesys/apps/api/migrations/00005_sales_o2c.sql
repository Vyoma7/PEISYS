-- +goose Up
alter table suppliers
  add column partner_type text not null default 'Supplier' check (partner_type in ('Supplier','Customer','Both')),
  add column customer_type text not null default 'Business',
  add column customer_since date,
  add column industry text not null default '',
  add column preferred_payment_method text not null default '',
  add column salesperson_assigned text not null default '';
create index suppliers_partner_type on suppliers(tenant_id,partner_type,supplier_status);

create table sales_sequences (
  tenant_id uuid not null references tenants(id), document_type text not null check(document_type in ('quotation','order','delivery','invoice','payment','return','credit_note')),
  fiscal_year integer not null, last_number bigint not null default 0, primary key(tenant_id,document_type,fiscal_year));

create table sales_quotations (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id), quotation_number text not null,
  quotation_date date not null, expiry_date date, customer_id uuid not null references suppliers(id), currency char(3) not null default 'INR',
  exchange_rate numeric(18,8) not null default 1 check(exchange_rate>0), payment_terms text not null default '', delivery_terms text not null default '',
  billing_address text not null default '', shipping_address text not null default '', salesperson text not null default '', reference_number text not null default '',
  notes text not null default '', subtotal_paise bigint not null default 0 check(subtotal_paise>=0), discount_paise bigint not null default 0 check(discount_paise>=0),
  tax_paise bigint not null default 0 check(tax_paise>=0), grand_total_paise bigint not null default 0 check(grand_total_paise>=0),
  status text not null default 'Draft' check(status in ('Draft','Pending Approval','Approved','Sent','Viewed','Accepted','Rejected','Expired','Converted to Sales Order','Cancelled')),
  version integer not null default 1, created_by uuid not null references users(id), modified_by uuid not null references users(id), created_at timestamptz not null default now(), modified_at timestamptz not null default now(),
  unique(tenant_id,quotation_number));
create index sales_quotations_tenant_date on sales_quotations(tenant_id,quotation_date desc);
create table sales_quotation_items (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id), quotation_id uuid not null references sales_quotations(id), line_number integer not null,
  product_id uuid references products(id), product_code text not null default '', product_name text not null, description text not null default '', barcode text not null default '', category text not null default '', unit text not null,
  quantity numeric(14,3) not null check(quantity>0), unit_price_paise bigint not null check(unit_price_paise>=0), discount_percent numeric(7,4) not null default 0 check(discount_percent between 0 and 100),
  tax_rate numeric(7,4) not null default 0 check(tax_rate between 0 and 100), taxable_paise bigint not null, tax_paise bigint not null, line_total_paise bigint not null, unique(quotation_id,line_number));

create table sales_orders (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id), order_number text not null, order_date date not null,
  customer_id uuid not null references suppliers(id), quotation_id uuid references sales_quotations(id), customer_po_number text not null default '', warehouse_id uuid references warehouses(id),
  currency char(3) not null default 'INR', exchange_rate numeric(18,8) not null default 1 check(exchange_rate>0), billing_address text not null default '', shipping_address text not null default '',
  payment_terms text not null default '', delivery_terms text not null default '', expected_delivery_date date, salesperson text not null default '', priority text not null default 'Normal', notes text not null default '',
  subtotal_paise bigint not null default 0, discount_paise bigint not null default 0, tax_paise bigint not null default 0, grand_total_paise bigint not null default 0,
  status text not null default 'Draft' check(status in ('Draft','Pending Approval','Approved','Confirmed','Partially Fulfilled','Ready for Delivery','Partially Delivered','Delivered','Partially Invoiced','Fully Invoiced','Completed','On Hold','Cancelled')),
  approval_status text not null default 'Draft', created_by uuid not null references users(id), modified_by uuid not null references users(id), approved_by uuid references users(id), approved_at timestamptz,
  created_at timestamptz not null default now(), modified_at timestamptz not null default now(), unique(tenant_id,order_number));
create index sales_orders_tenant_date on sales_orders(tenant_id,order_date desc);
create unique index sales_orders_quotation_uq on sales_orders(tenant_id,quotation_id) where quotation_id is not null;
create table sales_order_items (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id), order_id uuid not null references sales_orders(id), line_number integer not null,
  product_id uuid references products(id), product_code text not null default '', product_name text not null, description text not null default '', barcode text not null default '', category text not null default '', unit text not null,
  ordered_quantity numeric(14,3) not null check(ordered_quantity>0), reserved_quantity numeric(14,3) not null default 0, delivered_quantity numeric(14,3) not null default 0,
  invoiced_quantity numeric(14,3) not null default 0, unit_price_paise bigint not null check(unit_price_paise>=0), discount_percent numeric(7,4) not null default 0,
  tax_rate numeric(7,4) not null default 0, taxable_paise bigint not null, tax_paise bigint not null, line_total_paise bigint not null, unique(order_id,line_number));
create table sales_stock_reservations (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id), order_id uuid not null references sales_orders(id), order_item_id uuid not null references sales_order_items(id),
  product_id uuid not null references products(id), warehouse_id uuid not null references warehouses(id), quantity numeric(14,3) not null check(quantity>0), status text not null default 'Reserved' check(status in ('Reserved','Released','Fulfilled')),
  created_at timestamptz not null default now(), unique(order_item_id,warehouse_id));

create table sales_approvals (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id), entity_type text not null check(entity_type in ('quotation','order','invoice','credit_note','return')),
  entity_id uuid not null, actor_id uuid not null references users(id), action text not null, remarks text not null default '', created_at timestamptz not null default now());

-- Finance consumes these immutable business events later. This is an integration outbox, not a sales ledger.
create table finance_posting_outbox (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id), source_type text not null, source_id uuid not null,
  event_type text not null, currency char(3) not null, payload jsonb not null, state text not null default 'Pending' check(state in ('Pending','Processed','Failed')),
  created_at timestamptz not null default now(), processed_at timestamptz, unique(tenant_id,source_type,source_id,event_type));

-- +goose StatementBegin
do $$ declare t text; begin foreach t in array array['sales_quotations','sales_quotation_items','sales_orders','sales_order_items','sales_stock_reservations','sales_approvals','finance_posting_outbox'] loop
 execute format('alter table %I enable row level security',t); execute format('alter table %I force row level security',t);
 execute format('create policy tenant_iso on %I using (tenant_id = current_setting(''app.tenant_id'',true)::uuid) with check (tenant_id = current_setting(''app.tenant_id'',true)::uuid)',t);
 end loop; end $$;
-- +goose StatementEnd
-- +goose Down
drop table finance_posting_outbox,sales_approvals,sales_stock_reservations,sales_order_items,sales_orders,sales_quotation_items,sales_quotations,sales_sequences;
drop index suppliers_partner_type;
alter table suppliers drop column partner_type,drop column customer_type,drop column customer_since,drop column industry,drop column preferred_payment_method,drop column salesperson_assigned;
