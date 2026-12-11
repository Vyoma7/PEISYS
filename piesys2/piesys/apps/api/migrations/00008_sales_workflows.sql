-- +goose Up
create table recurring_invoice_items (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),template_id uuid not null references recurring_invoice_templates(id),product_id uuid references products(id),product_code text not null default '',product_name text not null,description text not null default '',unit text not null,
 quantity numeric(14,3) not null check(quantity>0),unit_price_paise bigint not null check(unit_price_paise>=0),discount_percent numeric(7,4) not null default 0,tax_rate numeric(7,4) not null default 0);
create table sales_lead_activities (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),lead_id uuid not null references sales_leads(id),actor_id uuid not null references users(id),activity_type text not null,subject text not null,notes text not null default '',next_follow_up date,created_at timestamptz not null default now());
create table customer_collection_notes (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),customer_id uuid not null references suppliers(id),invoice_id uuid references sales_invoices(id),actor_id uuid not null references users(id),note text not null,disputed boolean not null default false,created_at timestamptz not null default now());
create table sales_credit_applications (
 id uuid primary key default gen_random_uuid(),tenant_id uuid not null references tenants(id),credit_note_id uuid not null references sales_credit_notes(id),invoice_id uuid not null references sales_invoices(id),amount_paise bigint not null check(amount_paise>0),applied_by uuid not null references users(id),created_at timestamptz not null default now(),unique(credit_note_id,invoice_id));
-- +goose StatementBegin
do $$ declare t text; begin foreach t in array array['recurring_invoice_items','sales_lead_activities','customer_collection_notes','sales_credit_applications'] loop
 execute format('alter table %I enable row level security',t); execute format('alter table %I force row level security',t);
 execute format('create policy tenant_iso on %I using (tenant_id = current_setting(''app.tenant_id'',true)::uuid) with check (tenant_id = current_setting(''app.tenant_id'',true)::uuid)',t);
 end loop; end $$;
-- +goose StatementEnd
-- +goose Down
drop table sales_credit_applications,customer_collection_notes,sales_lead_activities,recurring_invoice_items;
