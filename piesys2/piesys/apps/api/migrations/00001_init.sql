-- +goose Up
create extension if not exists pgcrypto;
create table tenants (id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz not null default now());
create table users (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id),
  email text not null, name text not null, password_hash text not null,
  role text not null check (role in ('super_admin','org_admin','store_manager','inventory_manager','procurement_officer','sales_executive','warehouse_manager','accountant','auditor','custom')),
  apps text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','active','suspended')),
  created_at timestamptz not null default now());
create unique index users_email_uq on users (lower(email));
create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash bytea not null unique, expires_at timestamptz not null, created_at timestamptz not null default now());
create table audit_log (
  id bigserial primary key, tenant_id uuid, actor_id uuid,
  action text not null, entity text not null, entity_id text,
  before jsonb, after jsonb, reason text, ip text, created_at timestamptz not null default now());
create index audit_tenant_time on audit_log (tenant_id, created_at desc);
-- +goose StatementBegin
create function audit_immutable() returns trigger as $$ begin raise exception 'audit_log is append-only'; end $$ language plpgsql;
-- +goose StatementEnd
create trigger audit_no_change before update or delete on audit_log for each row execute function audit_immutable();
-- +goose Down
drop table audit_log, sessions, users, tenants; drop function audit_immutable();
