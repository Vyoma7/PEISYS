-- +goose Up
create table suppliers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id),
  code text not null,
  name text not null,
  category text not null default 'General',
  contact_person text not null default '',
  email text not null default '',
  phone text not null default '',
  billing_address text not null default '',
  shipping_address text not null default '',
  tax_registration_number text not null default '',
  country text not null default 'India',
  region text not null default '',
  payment_terms text not null default '',
  vendor_reference text not null default '',
  active boolean not null default true,
  created_by uuid references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, code),
  unique (tenant_id, name)
);

create table procurement_sequences (
  tenant_id uuid not null references tenants(id),
  series text not null,
  sequence_year integer not null,
  last_number bigint not null default 0,
  primary key (tenant_id, series, sequence_year)
);

create table purchase_orders (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id),
  po_number text not null,
  po_date date not null,
  po_type text not null check (po_type in ('Standard','Service','Blanket','Contract','Emergency')),
  requisition_reference text not null default '',
  rfq_reference text not null default '',
  quotation_reference text not null default '',
  company_name text not null default '',
  business_unit text not null default '',
  department text not null default '',
  purchase_location text not null default '',
  delivery_warehouse_id uuid references warehouses(id),
  buyer_name text not null default '',
  priority text not null default 'Normal' check (priority in ('Low','Normal','High','Urgent')),
  expected_delivery_date date,
  currency char(3) not null default 'INR',
  exchange_rate numeric(18,8) not null default 1 check (exchange_rate > 0),
  internal_reference text not null default '',
  remarks text not null default '',
  supplier_id uuid not null references suppliers(id),
  vendor_reference text not null default '',
  billing_address text not null default '',
  shipping_address text not null default '',
  delivery_method text not null default '',
  shipping_instructions text not null default '',
  transporter_name text not null default '',
  vehicle_number text not null default '',
  tracking_number text not null default '',
  consignment_number text not null default '',
  freight_responsibility text not null default '',
  delivery_contact text not null default '',
  delivery_remarks text not null default '',
  payment_terms text not null default '',
  delivery_terms text not null default '',
  warranty_terms text not null default '',
  return_policy text not null default '',
  cancellation_terms text not null default '',
  quality_inspection_required boolean not null default false,
  late_delivery_penalty text not null default '',
  special_instructions text not null default '',
  subtotal_paise bigint not null default 0 check (subtotal_paise >= 0),
  line_discount_paise bigint not null default 0 check (line_discount_paise >= 0),
  document_discount_paise bigint not null default 0 check (document_discount_paise >= 0),
  taxable_paise bigint not null default 0 check (taxable_paise >= 0),
  cgst_paise bigint not null default 0 check (cgst_paise >= 0),
  sgst_paise bigint not null default 0 check (sgst_paise >= 0),
  igst_paise bigint not null default 0 check (igst_paise >= 0),
  cess_paise bigint not null default 0 check (cess_paise >= 0),
  freight_paise bigint not null default 0 check (freight_paise >= 0),
  packaging_paise bigint not null default 0 check (packaging_paise >= 0),
  insurance_paise bigint not null default 0 check (insurance_paise >= 0),
  other_charges_paise bigint not null default 0 check (other_charges_paise >= 0),
  round_off_paise bigint not null default 0,
  grand_total_paise bigint not null default 0 check (grand_total_paise >= 0),
  advance_paise bigint not null default 0 check (advance_paise >= 0),
  outstanding_paise bigint not null default 0 check (outstanding_paise >= 0),
  status text not null default 'Draft' check (status in ('Draft','Pending Approval','Approved','Sent to Vendor','Acknowledged','Partially Received','Fully Received','On Hold','Rejected','Cancelled','Closed')),
  approval_status text not null default 'Draft' check (approval_status in ('Draft','Pending Approval','Approved','Rejected')),
  delivery_status text not null default 'Not Delivered' check (delivery_status in ('Not Delivered','Partially Received','Fully Received','Overdue')),
  invoice_status text not null default 'Not Invoiced' check (invoice_status in ('Not Invoiced','Partially Invoiced','Fully Invoiced','Mismatch')),
  payment_status text not null default 'Unpaid' check (payment_status in ('Unpaid','Partially Paid','Paid','Overdue')),
  created_by uuid not null references users(id),
  created_at timestamptz not null default now(),
  modified_by uuid not null references users(id),
  modified_at timestamptz not null default now(),
  submitted_by uuid references users(id),
  submitted_at timestamptz,
  approved_by uuid references users(id),
  approved_at timestamptz,
  approval_remarks text not null default '',
  rejected_by uuid references users(id),
  rejection_reason text not null default '',
  document_version integer not null default 1 check (document_version > 0),
  unique (tenant_id, po_number)
);
create index purchase_orders_tenant_date on purchase_orders(tenant_id, po_date desc);
create index purchase_orders_tenant_status on purchase_orders(tenant_id, status, created_at desc);
create index purchase_orders_supplier on purchase_orders(tenant_id, supplier_id, po_date desc);

create table purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id),
  purchase_order_id uuid not null references purchase_orders(id),
  line_number integer not null,
  item_kind text not null default 'Product' check (item_kind in ('Product','Service','Non-catalogue')),
  product_id uuid references products(id),
  product_code text not null default '',
  product_name text not null,
  barcode text not null default '',
  category text not null default '',
  description text not null default '',
  technical_specifications text not null default '',
  unit text not null,
  ordered_quantity numeric(14,3) not null check (ordered_quantity > 0),
  received_quantity numeric(14,3) not null default 0 check (received_quantity >= 0),
  unit_price_paise bigint not null check (unit_price_paise >= 0),
  discount_percent numeric(7,4) not null default 0 check (discount_percent between 0 and 100),
  discount_paise bigint not null default 0 check (discount_paise >= 0),
  document_discount_paise bigint not null default 0 check (document_discount_paise >= 0),
  tax_type text not null default 'CGST_SGST' check (tax_type in ('NONE','CGST_SGST','IGST')),
  tax_rate numeric(7,4) not null default 0 check (tax_rate between 0 and 100),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  additional_charges_paise bigint not null default 0 check (additional_charges_paise >= 0),
  line_subtotal_paise bigint not null default 0 check (line_subtotal_paise >= 0),
  line_total_paise bigint not null default 0 check (line_total_paise >= 0),
  expected_delivery_date date,
  delivery_warehouse_id uuid references warehouses(id),
  item_remarks text not null default '',
  created_at timestamptz not null default now(),
  unique (purchase_order_id, line_number)
);
create index purchase_order_items_product on purchase_order_items(tenant_id, product_id);

create table purchase_order_approvals (
  id bigserial primary key,
  tenant_id uuid not null references tenants(id),
  purchase_order_id uuid not null references purchase_orders(id),
  actor_id uuid not null references users(id),
  action text not null check (action in ('submitted','approved','rejected','sent','acknowledged','held','resumed','cancelled','closed')),
  remarks text not null default '',
  created_at timestamptz not null default now()
);
create index purchase_order_approvals_po on purchase_order_approvals(tenant_id, purchase_order_id, created_at desc);

create table purchase_order_revisions (
  id bigserial primary key,
  tenant_id uuid not null references tenants(id),
  purchase_order_id uuid not null references purchase_orders(id),
  version integer not null,
  actor_id uuid not null references users(id),
  snapshot jsonb not null,
  reason text not null default '',
  created_at timestamptz not null default now(),
  unique (purchase_order_id, version)
);

alter table suppliers enable row level security; alter table suppliers force row level security;
alter table procurement_sequences enable row level security; alter table procurement_sequences force row level security;
alter table purchase_orders enable row level security; alter table purchase_orders force row level security;
alter table purchase_order_items enable row level security; alter table purchase_order_items force row level security;
alter table purchase_order_approvals enable row level security; alter table purchase_order_approvals force row level security;
alter table purchase_order_revisions enable row level security; alter table purchase_order_revisions force row level security;
create policy tenant_iso on suppliers using (tenant_id = current_setting('app.tenant_id', true)::uuid) with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
create policy tenant_iso on procurement_sequences using (tenant_id = current_setting('app.tenant_id', true)::uuid) with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
create policy tenant_iso on purchase_orders using (tenant_id = current_setting('app.tenant_id', true)::uuid) with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
create policy tenant_iso on purchase_order_items using (tenant_id = current_setting('app.tenant_id', true)::uuid) with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
create policy tenant_iso on purchase_order_approvals using (tenant_id = current_setting('app.tenant_id', true)::uuid) with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
create policy tenant_iso on purchase_order_revisions using (tenant_id = current_setting('app.tenant_id', true)::uuid) with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
-- +goose StatementBegin
create function procurement_event_immutable() returns trigger as $$ begin raise exception 'procurement history is append-only'; end $$ language plpgsql;
-- +goose StatementEnd
create trigger po_approval_no_change before update or delete on purchase_order_approvals for each row execute function procurement_event_immutable();
create trigger po_revision_no_change before update or delete on purchase_order_revisions for each row execute function procurement_event_immutable();
-- +goose Down
drop table purchase_order_revisions, purchase_order_approvals, purchase_order_items, purchase_orders, procurement_sequences, suppliers;
drop function procurement_event_immutable();
