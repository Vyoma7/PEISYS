-- +goose Up
create unique index sales_invoice_delivery_uq on sales_invoices(tenant_id,delivery_id) where delivery_id is not null;
-- +goose Down
drop index sales_invoice_delivery_uq;
