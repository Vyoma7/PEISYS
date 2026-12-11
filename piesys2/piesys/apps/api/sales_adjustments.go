package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
)

type salesReturnLineInput struct {
	InvoiceItemID string  `json:"invoice_item_id"`
	Quantity      float64 `json:"quantity"`
	Condition     string  `json:"condition"`
	Disposition   string  `json:"disposition"`
}

func (a *app) listSalesReturns(w http.ResponseWriter, r *http.Request) {
	a.listAdjustmentDocs(w, r, false)
}

func (a *app) listSalesCreditNotes(w http.ResponseWriter, r *http.Request) {
	a.listAdjustmentDocs(w, r, true)
}

func (a *app) listAdjustmentDocs(w http.ResponseWriter, r *http.Request, credit bool) {
	p := who(r)
	q, pat, limit, off := paging(r)
	items := []map[string]any{}
	total := 0
	err := a.tx(r.Context(), p.TenantID, func(tx pgx.Tx) error {
		query := `select jsonb_build_object('id',d.id::text,'number',d.return_number,'document_date',d.return_date::text,'customer_name',coalesce(nullif(s.trade_name,''),s.name),'status',d.status,'reason',d.reason),count(*) over() from sales_returns d join suppliers s on s.id=d.customer_id where d.tenant_id=$1::uuid and ($2='' or d.return_number ilike $3 or s.name ilike $3) order by d.return_date desc,d.created_at desc limit $4 offset $5`
		if credit {
			query = `select jsonb_build_object('id',d.id::text,'number',d.credit_note_number,'document_date',d.credit_date::text,'customer_name',coalesce(nullif(s.trade_name,''),s.name),'status',d.status,'reason',d.reason,'total_paise',d.total_paise,'remaining_paise',d.remaining_paise),count(*) over() from sales_credit_notes d join suppliers s on s.id=d.customer_id where d.tenant_id=$1::uuid and ($2='' or d.credit_note_number ilike $3 or s.name ilike $3) order by d.credit_date desc,d.created_at desc limit $4 offset $5`
		}
		rows, e := tx.Query(r.Context(), query, p.TenantID, q, pat, limit, off)
		if e != nil { return e }
		defer rows.Close()
		for rows.Next() { var b []byte; if e = rows.Scan(&b, &total); e != nil { return e }; var x map[string]any; if e = json.Unmarshal(b, &x); e != nil { return e }; items = append(items, x) }
		return rows.Err()
	})
	if err != nil { fail(w, 500, "Couldn't load sales adjustments."); return }
	reply(w, 200, map[string]any{"items": items, "total": total})
}

func (a *app) createSalesReturn(w http.ResponseWriter, r *http.Request) {
	p := who(r)
	var in struct { CustomerID string `json:"customer_id"`; InvoiceID string `json:"invoice_id"`; WarehouseID string `json:"warehouse_id"`; Date string `json:"return_date"`; Reason string `json:"reason"`; Items []salesReturnLineInput `json:"items"` }
	if json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&in) != nil { fail(w,400,"Invalid return data."); return }
	d, e := optionalDate(in.Date); if e != nil || d == nil || in.CustomerID == "" || in.WarehouseID == "" || strings.TrimSpace(in.Reason) == "" || len(in.Items)==0 { fail(w,422,"Choose a customer, warehouse, date, reason and at least one invoice line."); return }
	dateVal := d.(time.Time); var id, number string
	err := a.tx(r.Context(), p.TenantID, func(tx pgx.Tx) error {
		var seq int64
		if e:=tx.QueryRow(r.Context(),`insert into sales_sequences(tenant_id,document_type,fiscal_year,last_number) values($1::uuid,'return',$2,1) on conflict(tenant_id,document_type,fiscal_year) do update set last_number=sales_sequences.last_number+1 returning last_number`,p.TenantID,dateVal.Year()).Scan(&seq); e!=nil{return e}
		number=fmt.Sprintf("RET-%d-%06d",dateVal.Year(),seq)
		if e:=tx.QueryRow(r.Context(),`insert into sales_returns(tenant_id,return_number,return_date,customer_id,invoice_id,warehouse_id,reason,created_by) values($1::uuid,$2,$3,$4::uuid,$5::uuid,$6::uuid,$7,$8::uuid) returning id::text`,p.TenantID,number,d,in.CustomerID,in.InvoiceID,in.WarehouseID,in.Reason,p.UserID).Scan(&id);e!=nil{return e}
		for _, line := range in.Items {
			if line.Quantity<=0 { return errors.New("Return quantities must be positive.") }
			if line.Condition=="" { line.Condition="Opened" }; if line.Disposition=="" { line.Disposition="Quarantine" }
			var product,code,name string; var price int64; var rate,eligible float64
			e:=tx.QueryRow(r.Context(),`select ii.product_id::text,ii.product_code,ii.product_name,ii.unit_price_paise,ii.tax_rate::float8,ii.quantity::float8-coalesce((select sum(ri.quantity) from sales_return_items ri join sales_returns sr on sr.id=ri.return_id where ri.invoice_item_id=ii.id and sr.status not in ('Rejected','Cancelled')),0) from sales_invoice_items ii join sales_invoices inv on inv.id=ii.invoice_id where ii.id=$1::uuid and ii.invoice_id=$2::uuid and inv.customer_id=$3::uuid and inv.tenant_id=$4::uuid and inv.status in ('Issued','Sent','Partially Paid','Paid','Overdue','Credited') for update of ii`,line.InvoiceItemID,in.InvoiceID,in.CustomerID,p.TenantID).Scan(&product,&code,&name,&price,&rate,&eligible)
			if e!=nil{return errNotFound}; if line.Quantity>eligible{return fmt.Errorf("Return quantity exceeds the eligible invoiced quantity for %s.",name)}
			if _,e=tx.Exec(r.Context(),`insert into sales_return_items(tenant_id,return_id,invoice_item_id,product_id,product_code,product_name,quantity,unit_price_paise,tax_rate,condition,disposition) values($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5,$6,$7,$8,$9,$10,$11)`,p.TenantID,id,line.InvoiceItemID,product,code,name,line.Quantity,price,rate,line.Condition,line.Disposition);e!=nil{return e}
		}
		return nil
	})
	if errors.Is(err,errNotFound){fail(w,404,"Invoice line not found for the selected customer.");return}; if err!=nil{fail(w,422,err.Error());return}
	a.audit(r.Context(),&p.TenantID,&p.UserID,"sales_return.created","sales_return",id,map[string]string{"number":number,"invoice_id":in.InvoiceID},ip(r)); reply(w,201,map[string]string{"id":id,"number":number,"status":"Draft"})
}

func (a *app) approveSalesReturn(w http.ResponseWriter, r *http.Request) {
	p:=who(r); id:=chi.URLParam(r,"id"); var status string
	err:=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{e:=tx.QueryRow(r.Context(),`update sales_returns set status='Approved' where id=$1::uuid and tenant_id=$2::uuid and status in ('Draft','Requested') returning status`,id,p.TenantID).Scan(&status);if e==pgx.ErrNoRows{return errNotFound};return e})
	if errors.Is(err,errNotFound){fail(w,409,"Only draft or requested returns can be approved.");return};if err!=nil{fail(w,500,"Couldn't approve return.");return};a.audit(r.Context(),&p.TenantID,&p.UserID,"sales_return.approved","sales_return",id,nil,ip(r));reply(w,200,map[string]string{"status":status})
}

func (a *app) receiveSalesReturn(w http.ResponseWriter, r *http.Request) {
	p:=who(r);id:=chi.URLParam(r,"id"); err:=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{
		var status,warehouse,number string; if e:=tx.QueryRow(r.Context(),`select status,warehouse_id::text,return_number from sales_returns where id=$1::uuid and tenant_id=$2::uuid for update`,id,p.TenantID).Scan(&status,&warehouse,&number);e!=nil{return errNotFound};if status!="Approved"{return errors.New("Only approved returns can be received.")}
		rows,e:=tx.Query(r.Context(),`select product_id::text,quantity::float8,disposition,id::text from sales_return_items where return_id=$1::uuid and tenant_id=$2::uuid for update`,id,p.TenantID);if e!=nil{return e};type ln struct{product,disposition,item string;qty float64};lines:=[]ln{};for rows.Next(){var x ln;if e=rows.Scan(&x.product,&x.qty,&x.disposition,&x.item);e!=nil{rows.Close();return e};lines=append(lines,x)};if e=rows.Err();e!=nil{rows.Close();return e};rows.Close();if len(lines)==0{return errors.New("Return contains no lines.")}
		for _,x:=range lines { if x.disposition!="Restock"{continue};key:=number+":"+x.item;if _,e=tx.Exec(r.Context(),`insert into stock_movements(tenant_id,product_id,warehouse_id,qty_delta,kind,reason,ref_type,ref_id,actor_id,idempotency_key) values($1::uuid,$2::uuid,$3::uuid,$4::numeric,'inward','Authorized sales return receipt','sales_return',$5,$6::uuid,$7)`,p.TenantID,x.product,warehouse,x.qty,id,p.UserID,key);e!=nil{return e};if _,e=tx.Exec(r.Context(),`insert into stock_levels(tenant_id,product_id,warehouse_id,qty) values($1::uuid,$2::uuid,$3::uuid,$4::numeric) on conflict(tenant_id,product_id,warehouse_id) do update set qty=stock_levels.qty+excluded.qty`,p.TenantID,x.product,warehouse,x.qty);e!=nil{return e};if _,e=tx.Exec(r.Context(),`update sales_return_items set received_quantity=quantity where id=$1::uuid`,x.item);e!=nil{return e} }
		_,e=tx.Exec(r.Context(),`update sales_returns set status='Received',received_by=$2::uuid,received_at=now() where id=$1::uuid`,id,p.UserID);return e
	})
	if errors.Is(err,errNotFound){fail(w,404,"Return not found.");return};if err!=nil{fail(w,409,err.Error());return};a.audit(r.Context(),&p.TenantID,&p.UserID,"sales_return.received","sales_return",id,nil,ip(r));reply(w,200,map[string]string{"status":"Received"})
}

func (a *app) createSalesCreditNote(w http.ResponseWriter,r *http.Request){
	p:=who(r);var in struct{InvoiceID string `json:"invoice_id"`;Date string `json:"credit_date"`;Reason string `json:"reason"`;Amount int64 `json:"amount_paise"`;Tax int64 `json:"tax_paise"`};if json.NewDecoder(http.MaxBytesReader(w,r.Body,1<<20)).Decode(&in)!=nil{fail(w,400,"Invalid credit note data.");return};d,e:=optionalDate(in.Date);if e!=nil||d==nil||in.InvoiceID==""||in.Amount<=0||in.Tax<0{fail(w,422,"Choose an invoice, date, reason, and positive credit amount.");return};dateVal:=d.(time.Time);var id,num string;err:=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{var customer string;var balance int64;if e:=tx.QueryRow(r.Context(),`select customer_id::text,balance_due_paise from sales_invoices where id=$1::uuid and tenant_id=$2::uuid and status in ('Issued','Sent','Partially Paid','Paid','Overdue','Credited') for update`,in.InvoiceID,p.TenantID).Scan(&customer,&balance);e!=nil{return errNotFound};if in.Amount>balance{return errors.New("Credit note exceeds the invoice outstanding balance.")};var seq int64;if e:=tx.QueryRow(r.Context(),`insert into sales_sequences(tenant_id,document_type,fiscal_year,last_number) values($1::uuid,'credit_note',$2,1) on conflict(tenant_id,document_type,fiscal_year) do update set last_number=sales_sequences.last_number+1 returning last_number`,p.TenantID,dateVal.Year()).Scan(&seq);e!=nil{return e};num=fmt.Sprintf("CN-%d-%06d",dateVal.Year(),seq);return tx.QueryRow(r.Context(),`insert into sales_credit_notes(tenant_id,credit_note_number,credit_date,customer_id,invoice_id,reason,total_paise,remaining_paise,created_by) values($1::uuid,$2,$3,$4::uuid,$5::uuid,$6,$7,$7,$8::uuid) returning id::text`,p.TenantID,num,d,customer,in.InvoiceID,in.Reason,in.Amount,p.UserID).Scan(&id)});if errors.Is(err,errNotFound){fail(w,404,"Issued invoice not found.");return};if err!=nil{fail(w,409,err.Error());return};a.audit(r.Context(),&p.TenantID,&p.UserID,"sales_credit_note.created","sales_credit_note",id,map[string]string{"number":num,"invoice_id":in.InvoiceID},ip(r));reply(w,201,map[string]string{"id":id,"number":num,"status":"Draft"})
}

func (a *app) issueSalesCreditNote(w http.ResponseWriter,r *http.Request){
	p:=who(r);id:=chi.URLParam(r,"id");var number,customer,invoice,currency string;var amount int64;err:=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{if e:=tx.QueryRow(r.Context(),`select cn.credit_note_number,cn.customer_id::text,coalesce(cn.invoice_id::text,''),cn.total_paise,i.currency,cn.status from sales_credit_notes cn left join sales_invoices i on i.id=cn.invoice_id where cn.id=$1::uuid and cn.tenant_id=$2::uuid for update of cn`,id,p.TenantID).Scan(&number,&customer,&invoice,&amount,&currency,new(string));e!=nil{return errNotFound};var status string;if e:=tx.QueryRow(r.Context(),`select status from sales_credit_notes where id=$1::uuid`,id).Scan(&status);e!=nil{return e};if status!="Draft"&&status!="Approved"&&status!="Pending Approval"{return errors.New("Only draft or approved credit notes can be issued.")};if invoice==""{return errors.New("Credit note must reference an invoice before issue.")};var balance int64;if e:=tx.QueryRow(r.Context(),`select balance_due_paise from sales_invoices where id=$1::uuid and tenant_id=$2::uuid for update`,invoice,p.TenantID).Scan(&balance);e!=nil{return errNotFound};if amount>balance{return errors.New("Credit note exceeds the invoice outstanding balance.")};if _,e:=tx.Exec(r.Context(),`update sales_invoices set balance_due_paise=balance_due_paise-$2,status=case when balance_due_paise-$2=0 then 'Credited' else status end,modified_at=now() where id=$1::uuid`,invoice,amount);e!=nil{return e};if _,e:=tx.Exec(r.Context(),`update sales_credit_notes set status='Issued',issued_by=$2::uuid,issued_at=now() where id=$1::uuid`,id,p.UserID);e!=nil{return e};payload,_:=json.Marshal(map[string]any{"credit_note_number":number,"customer_id":customer,"invoice_id":invoice,"credit_paise":amount,"currency":currency,"source":"sales_credit_note"});_,e:=tx.Exec(r.Context(),`insert into finance_posting_outbox(tenant_id,source_type,source_id,event_type,currency,payload) values($1::uuid,'sales_credit_note',$2::uuid,'credit_note.issued',$3,$4::jsonb)`,p.TenantID,id,currency,string(payload));return e});if errors.Is(err,errNotFound){fail(w,404,"Credit note not found.");return};if err!=nil{fail(w,409,err.Error());return};a.audit(r.Context(),&p.TenantID,&p.UserID,"sales_credit_note.issued","sales_credit_note",id,map[string]string{"number":number},ip(r));reply(w,200,map[string]string{"status":"Issued"})
}
