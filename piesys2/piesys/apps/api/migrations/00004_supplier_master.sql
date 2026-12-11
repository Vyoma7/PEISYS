-- +goose Up
alter table suppliers
  add column supplier_profile jsonb not null default '{}'::jsonb,
  add column supplier_type text not null default 'Other',
  add column trade_name text not null default '',
  add column subcategory text not null default '',
  add column business_registration_number text not null default '',
  add column website text not null default '',
  add column year_established integer,
  add column company_description text not null default '',
  add column parent_company text not null default '',
  add column registration_date date,
  add column designation text not null default '',
  add column contact_department text not null default '',
  add column alternate_phone text not null default '',
  add column alternate_email text not null default '',
  add column fax_number text not null default '',
  add column preferred_communication text not null default '',
  add column contact_remarks text not null default '',
  add column city text not null default '',
  add column district text not null default '',
  add column postal_code text not null default '',
  add column street_address text not null default '',
  add column registered_address text not null default '',
  add column tax_registration_type text not null default '',
  add column pan_number text not null default '',
  add column tan_number text not null default '',
  add column cin_number text not null default '',
  add column tax_classification text not null default '',
  add column tax_exempt boolean not null default false,
  add column tax_country text not null default '',
  add column tax_verification_status text not null default 'Not Verified',
  add column default_currency char(3) not null default 'INR',
  add column credit_period_days integer not null default 0 check (credit_period_days >= 0),
  add column credit_limit_paise bigint not null default 0 check (credit_limit_paise >= 0),
  add column advance_payment_terms text not null default '',
  add column freight_terms text not null default '',
  add column minimum_order_value_paise bigint not null default 0 check (minimum_order_value_paise >= 0),
  add column standard_discount numeric(7,4) not null default 0 check (standard_discount between 0 and 100),
  add column warranty_terms text not null default '',
  add column return_policy text not null default '',
  add column cancellation_terms text not null default '',
  add column contract_reference text not null default '',
  add column contract_start_date date,
  add column contract_expiry_date date,
  add column commercial_remarks text not null default '',
  add column supplier_status text not null default 'Active' check (supplier_status in ('Active','Inactive','Suspended','Blocked')),
  add column onboarding_status text not null default 'Draft' check (onboarding_status in ('Draft','Submitted','Under Review','Approved','Rejected')),
  add column approval_status text not null default 'Pending' check (approval_status in ('Pending','Approved','Rejected')),
  add column risk_category text not null default 'Low' check (risk_category in ('Low','Medium','High','Critical')),
  add column preferred boolean not null default false,
  add column restriction_reason text not null default '',
  add column account_manager text not null default '',
  add column internal_remarks text not null default '',
  add column overall_rating numeric(3,2) check (overall_rating between 0 and 5),
  add column evaluation_remarks text not null default '',
  add column last_evaluation_date date,
  add column next_evaluation_date date,
  add column modified_by uuid references users(id);

create table supplier_categories (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id),
  name text not null,
  description text not null default '',
  active boolean not null default true,
  created_by uuid not null references users(id),
  created_at timestamptz not null default now(),
  unique(tenant_id,name)
);
create table supplier_contacts (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id),
  supplier_id uuid not null references suppliers(id), name text not null, designation text not null default '',
  department text not null default '', email text not null default '', phone text not null default '',
  primary_contact boolean not null default false, remarks text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index supplier_one_primary_contact on supplier_contacts(tenant_id,supplier_id) where primary_contact;
create table supplier_addresses (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id),
  supplier_id uuid not null references suppliers(id), address_type text not null check(address_type in ('Registered','Billing','Shipping','Branch')),
  label text not null default '', country text not null default '', region text not null default '', city text not null default '',
  district text not null default '', postal_code text not null default '', street_address text not null default '',
  is_default boolean not null default false, created_at timestamptz not null default now()
);
create table supplier_tax_registrations (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id),
  supplier_id uuid not null references suppliers(id), registration_type text not null, registration_number text not null,
  country text not null default '', effective_date date, expiry_date date, verification_status text not null default 'Not Verified'
    check(verification_status in ('Not Verified','Pending','Verified','Expired','Rejected')),
  verification_remarks text not null default '', verified_by uuid references users(id), verified_at timestamptz,
  created_at timestamptz not null default now(), unique(tenant_id,country,registration_type,registration_number)
);
create table supplier_bank_accounts (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id),
  supplier_id uuid not null references suppliers(id), bank_name text not null, account_holder_name text not null,
  account_number_ciphertext text not null, account_last4 text not null, account_type text not null default '',
  ifsc_code text not null default '', swift_bic text not null default '', iban_ciphertext text not null default '',
  bank_branch text not null default '', bank_country text not null default '', bank_currency char(3) not null default 'INR',
  preferred_payment_method text not null default '', verification_status text not null default 'Not Verified'
    check(verification_status in ('Not Verified','Pending','Verified','Rejected')),
  verification_remarks text not null default '', verified_by uuid references users(id), verified_at timestamptz,
  is_default boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index supplier_one_default_bank on supplier_bank_accounts(tenant_id,supplier_id) where is_default;
create table supplier_product_mappings (
  id uuid primary key default gen_random_uuid(), tenant_id uuid not null references tenants(id),
  supplier_id uuid not null references suppliers(id), product_id uuid references products(id),
  supplier_product_code text not null default '', supplier_product_description text not null default '',
  brand text not null default '', min_order_quantity numeric(14,3) not null default 0 check(min_order_quantity >= 0),
  lead_time_days integer not null default 0 check(lead_time_days >= 0), currency char(3) not null default 'INR',
  unit_price_paise bigint not null default 0 check(unit_price_paise >= 0), price_valid_from date, price_valid_to date,
  min_purchase_value_paise bigint not null default 0 check(min_purchase_value_paise >= 0), created_at timestamptz not null default now()
);
create index supplier_product_lookup on supplier_product_mappings(tenant_id,supplier_id,product_id);
create table supplier_status_history (
  id bigserial primary key, tenant_id uuid not null references tenants(id), supplier_id uuid not null references suppliers(id),
  actor_id uuid not null references users(id), old_status text not null, new_status text not null, reason text not null default '',
  created_at timestamptz not null default now()
);

-- +goose StatementBegin
do $$ declare t text; begin
  foreach t in array array['supplier_categories','supplier_contacts','supplier_addresses','supplier_tax_registrations','supplier_bank_accounts','supplier_product_mappings','supplier_status_history'] loop
    execute format('alter table %I enable row level security',t);
    execute format('alter table %I force row level security',t);
    execute format('create policy tenant_iso on %I using (tenant_id = current_setting(''app.tenant_id'', true)::uuid) with check (tenant_id = current_setting(''app.tenant_id'', true)::uuid)',t);
  end loop;
end $$;
-- +goose StatementEnd

-- +goose Down
drop table supplier_status_history,supplier_product_mappings,supplier_bank_accounts,supplier_tax_registrations,supplier_addresses,supplier_contacts,supplier_categories;
alter table suppliers drop column supplier_profile, drop column supplier_type, drop column trade_name, drop column subcategory, drop column business_registration_number,
  drop column website, drop column year_established, drop column company_description, drop column parent_company, drop column registration_date,
  drop column designation, drop column contact_department, drop column alternate_phone, drop column alternate_email, drop column fax_number,
  drop column preferred_communication, drop column contact_remarks, drop column city, drop column district, drop column postal_code,
  drop column street_address, drop column registered_address, drop column tax_registration_type, drop column pan_number, drop column tan_number,
  drop column cin_number, drop column tax_classification, drop column tax_exempt, drop column tax_country, drop column tax_verification_status,
  drop column default_currency, drop column credit_period_days, drop column credit_limit_paise, drop column advance_payment_terms,
  drop column freight_terms, drop column minimum_order_value_paise, drop column standard_discount, drop column warranty_terms,
  drop column return_policy, drop column cancellation_terms, drop column contract_reference, drop column contract_start_date,
  drop column contract_expiry_date, drop column commercial_remarks, drop column supplier_status, drop column onboarding_status,
  drop column approval_status, drop column risk_category, drop column preferred, drop column restriction_reason, drop column account_manager,
  drop column internal_remarks, drop column overall_rating, drop column evaluation_remarks, drop column last_evaluation_date,
  drop column next_evaluation_date, drop column modified_by;
