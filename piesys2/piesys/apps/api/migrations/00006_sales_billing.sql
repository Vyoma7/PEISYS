-- +goose Up
create table sales_deliveries (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),delivery_number text not null,delivery_date date not null,order_id uuid not null references sales_orders(id),
 customer_id uuid not null references suppliers(id),warehouse_id uuid not null references warehouses(id),shipping_address text not null default '',delivery_method text not null default '',transporter text not null default '',tracking_number text not null default '',vehicle_number text not null default '',
 status text not null default 'Draft' check(status in ('Draft','Pending Approval','Ready for Dispatch','Dispatched','In Transit','Partially Delivered','Delivered','Delivery Failed','Returned')),
 remarks text not null default '',created_by uuid not null references users(id),dispatched_by uuid references users(id),dispatched_at timestamptz,created_at timestamptz not null default now(),unique(tenant_id,delivery_number));
create index sales_deliveries_order on sales_deliveries(tenant_id,order_id,delivery_date desc);
create table sales_delivery_items (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),delivery_id uuid not null references sales_deliveries(id),order_item_id uuid not null references sales_order_items(id),product_id uuid not null references products(id),
 product_code text not null,product_name text not null,unit text not null,quantity numeric(14,3) not null check(quantity>0),batch_number text not null default '',serial_numbers jsonb not null default '[]',bin_location text not null default '',unique(delivery_id,order_item_id));

create table sales_invoices (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),invoice_number text not null,invoice_type text not null default 'Tax Invoice',invoice_date date not null,due_date date,customer_id uuid not null references suppliers(id),order_id uuid references sales_orders(id),delivery_id uuid references sales_deliveries(id),
 currency char(3) not null default 'INR',exchange_rate numeric(18,8) not null default 1 check(exchange_rate>0),billing_address text not null default '',shipping_address text not null default '',tax_jurisdiction text not null default '',place_of_supply text not null default '',payment_terms text not null default '',notes text not null default '',terms text not null default '',
 subtotal_paise bigint not null default 0,discount_paise bigint not null default 0,taxable_paise bigint not null default 0,tax_paise bigint not null default 0,grand_total_paise bigint not null default 0,amount_paid_paise bigint not null default 0,credit_applied_paise bigint not null default 0,balance_due_paise bigint not null default 0,
 status text not null default 'Draft' check(status in ('Draft','Pending Approval','Approved','Issued','Sent','Partially Paid','Paid','Overdue','Disputed','Cancelled','Credited')),
 accounting_status text not null default 'Not Posted' check(accounting_status in ('Not Posted','Pending Finance','Posted','Failed','Reversed')),
 created_by uuid not null references users(id),issued_by uuid references users(id),issued_at timestamptz,created_at timestamptz not null default now(),modified_at timestamptz not null default now(),unique(tenant_id,invoice_number));
create index sales_invoices_receivable on sales_invoices(tenant_id,status,due_date);
create index sales_invoices_customer on sales_invoices(tenant_id,customer_id,invoice_date desc);
create table sales_invoice_items (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),invoice_id uuid not null references sales_invoices(id),product_id uuid references products(id),order_item_id uuid references sales_order_items(id),delivery_item_id uuid references sales_delivery_items(id),line_number integer not null,
 product_code text not null default '',product_name text not null,description text not null default '',barcode text not null default '',unit text not null,quantity numeric(14,3) not null check(quantity>0),unit_price_paise bigint not null,discount_percent numeric(7,4) not null default 0,tax_code text not null default '',tax_rate numeric(7,4) not null default 0,taxable_paise bigint not null,tax_paise bigint not null,line_total_paise bigint not null,unique(invoice_id,line_number));

create table customer_payments (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),receipt_number text not null,payment_date date not null,customer_id uuid not null references suppliers(id),payment_method text not null,payment_reference text not null default '',transaction_id text not null default '',currency char(3) not null default 'INR',exchange_rate numeric(18,8) not null default 1 check(exchange_rate>0),received_amount_paise bigint not null check(received_amount_paise>0),allocated_amount_paise bigint not null default 0,unallocated_amount_paise bigint not null default 0,
 status text not null default 'Posted' check(status in ('Pending','Posted','Failed','Reversed')),notes text not null default '',received_by uuid not null references users(id),created_at timestamptz not null default now(),unique(tenant_id,receipt_number));
create table customer_payment_allocations (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),payment_id uuid not null references customer_payments(id),invoice_id uuid not null references sales_invoices(id),amount_paise bigint not null check(amount_paise>0),allocated_by uuid not null references users(id),created_at timestamptz not null default now(),unique(payment_id,invoice_id));
create index customer_payments_customer on customer_payments(tenant_id,customer_id,payment_date desc);

create table sales_returns (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),return_number text not null,return_date date not null,customer_id uuid not null references suppliers(id),invoice_id uuid references sales_invoices(id),order_id uuid references sales_orders(id),warehouse_id uuid not null references warehouses(id),reason text not null,refund_preference text not null default 'Credit Note',status text not null default 'Draft' check(status in ('Draft','Requested','Approved','Received','Under Inspection','Accepted','Rejected','Completed','Cancelled')),
 created_by uuid not null references users(id),received_by uuid references users(id),received_at timestamptz,created_at timestamptz not null default now(),unique(tenant_id,return_number));
create table sales_return_items (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),return_id uuid not null references sales_returns(id),invoice_item_id uuid references sales_invoice_items(id),product_id uuid not null references products(id),product_code text not null,product_name text not null,quantity numeric(14,3) not null check(quantity>0),unit_price_paise bigint not null,tax_rate numeric(7,4) not null default 0,condition text not null default 'Opened' check(condition in ('New','Opened','Damaged','Defective','Used','Unusable')),
 disposition text not null default 'Quarantine' check(disposition in ('Restock','Quarantine','Repair','Scrap','Return to Supplier')),received_quantity numeric(14,3) not null default 0);
create table sales_credit_notes (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),credit_note_number text not null,credit_date date not null,customer_id uuid not null references suppliers(id),invoice_id uuid references sales_invoices(id),return_id uuid references sales_returns(id),reason text not null,total_paise bigint not null check(total_paise>=0),applied_paise bigint not null default 0,remaining_paise bigint not null default 0,status text not null default 'Draft' check(status in ('Draft','Pending Approval','Approved','Issued','Partially Applied','Fully Applied','Cancelled')),
 created_by uuid not null references users(id),issued_by uuid references users(id),issued_at timestamptz,created_at timestamptz not null default now(),unique(tenant_id,credit_note_number));
create table sales_credit_note_items (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),credit_note_id uuid not null references sales_credit_notes(id),product_id uuid references products(id),product_name text not null,quantity numeric(14,3) not null default 0,amount_paise bigint not null,tax_paise bigint not null default 0);

create table recurring_invoice_templates (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),template_name text not null,customer_id uuid not null references suppliers(id),frequency text not null check(frequency in ('Daily','Weekly','Monthly','Quarterly','Half-Yearly','Yearly','Custom Interval')),
 interval_count integer not null default 1 check(interval_count>0),start_date date not null,end_date date,next_invoice_date date not null,currency char(3) not null default 'INR',payment_terms text not null default '',active boolean not null default true,created_by uuid not null references users(id),created_at timestamptz not null default now());
create table sales_leads (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),lead_name text not null,organization text not null default '',contact_person text not null default '',email text not null default '',phone text not null default '',source text not null default '',industry text not null default '',estimated_value_paise bigint not null default 0,expected_close_date date,salesperson text not null default '',status text not null default 'New' check(status in ('New','Contacted','Qualified','Proposal','Negotiation','Won','Lost')),priority text not null default 'Normal',notes text not null default '',follow_up_date date,converted_customer_id uuid references suppliers(id),created_by uuid not null references users(id),created_at timestamptz not null default now());
create table sales_tax_codes (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),code text not null,name text not null,country text not null,region text not null default '',tax_rate numeric(7,4) not null check(tax_rate between 0 and 100),calculation_method text not null default 'Exclusive' check(calculation_method in ('Inclusive','Exclusive')),effective_date date not null,expiry_date date,active boolean not null default true,unique(tenant_id,code,effective_date));
create table sales_price_lists (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),name text not null,currency char(3) not null default 'INR',customer_id uuid references suppliers(id),effective_from date not null,effective_to date,active boolean not null default true,unique(tenant_id,name));
create table sales_price_list_items (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),price_list_id uuid not null references sales_price_lists(id),product_id uuid not null references products(id),unit_price_paise bigint not null check(unit_price_paise>=0),minimum_quantity numeric(14,3) not null default 1,unique(price_list_id,product_id,minimum_quantity));

-- +goose StatementBegin
do $$ declare t text; begin foreach t in array array['sales_deliveries','sales_delivery_items','sales_invoices','sales_invoice_items','customer_payments','customer_payment_allocations','sales_returns','sales_return_items','sales_credit_notes','sales_credit_note_items','recurring_invoice_templates','sales_leads','sales_tax_codes','sales_price_lists','sales_price_list_items'] loop
 execute format('alter table %I enable row level security',t); execute format('alter table %I force row level security',t);
 execute format('create policy tenant_iso on %I using (tenant_id = current_setting(''app.tenant_id'',true)::uuid) with check (tenant_id = current_setting(''app.tenant_id'',true)::uuid)',t);
 end loop; end $$;
-- +goose StatementEnd
-- +goose Down
drop table sales_price_list_items,sales_price_lists,sales_tax_codes,sales_leads,recurring_invoice_templates,sales_credit_note_items,sales_credit_notes,sales_return_items,sales_returns,customer_payment_allocations,customer_payments,sales_invoice_items,sales_invoices,sales_delivery_items,sales_deliveries;
