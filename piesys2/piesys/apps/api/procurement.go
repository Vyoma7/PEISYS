package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
)

type Supplier struct {
	ID string `json:"id"`
	Code string `json:"code"`
	Name string `json:"name"`
	Category string `json:"category"`
	ContactPerson string `json:"contact_person"`
	Email string `json:"email"`
	Phone string `json:"phone"`
	BillingAddress string `json:"billing_address"`
	ShippingAddress string `json:"shipping_address"`
	TaxRegistrationNumber string `json:"tax_registration_number"`
	Country string `json:"country"`
	Region string `json:"region"`
	PaymentTerms string `json:"payment_terms"`
	VendorReference string `json:"vendor_reference"`
	Active bool `json:"active"`
}

func (a *app) listSuppliers(w http.ResponseWriter, r *http.Request) {
	p := who(r); q, pat, limit, off := paging(r); items := []Supplier{}; total := 0
	err := a.tx(r.Context(), p.TenantID, func(tx pgx.Tx) error {
		rows, err := tx.Query(r.Context(), `select id::text,code,name,category,contact_person,email,phone,billing_address,shipping_address,tax_registration_number,country,region,payment_terms,vendor_reference,active,count(*) over() from suppliers where tenant_id=$1::uuid and ($2='' or name ilike $3 or code ilike $3) order by name limit $4 offset $5`, p.TenantID, q, pat, limit, off)
		if err != nil { return err }; defer rows.Close()
		for rows.Next() { var x Supplier; if err := rows.Scan(&x.ID,&x.Code,&x.Name,&x.Category,&x.ContactPerson,&x.Email,&x.Phone,&x.BillingAddress,&x.ShippingAddress,&x.TaxRegistrationNumber,&x.Country,&x.Region,&x.PaymentTerms,&x.VendorReference,&x.Active,&total); err != nil { return err }; items=append(items,x) }
		return rows.Err()
	})
	if err != nil { fail(w,500,"Couldn't load suppliers."); return }; reply(w,200,map[string]any{"items":items,"total":total})
}

func (a *app) createSupplier(w http.ResponseWriter, r *http.Request) {
	p := who(r); var in Supplier
	if json.NewDecoder(http.MaxBytesReader(w,r.Body,32768)).Decode(&in)!=nil { fail(w,400,"Invalid supplier data."); return }
	in.Code=strings.ToUpper(strings.TrimSpace(in.Code)); in.Name=strings.TrimSpace(in.Name)
	if in.Code=="" || in.Name=="" { fail(w,422,"Supplier code and name are required."); return }
	if in.Category=="" { in.Category="General" }; if in.Country=="" { in.Country="India" }; in.Active=true
	var id string
	err:=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{return tx.QueryRow(r.Context(),`insert into suppliers (tenant_id,code,name,category,contact_person,email,phone,billing_address,shipping_address,tax_registration_number,country,region,payment_terms,vendor_reference,created_by) values ($1::uuid,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::uuid) returning id::text`,p.TenantID,in.Code,in.Name,in.Category,in.ContactPerson,in.Email,in.Phone,in.BillingAddress,in.ShippingAddress,in.TaxRegistrationNumber,in.Country,in.Region,in.PaymentTerms,in.VendorReference,p.UserID).Scan(&id)})
	if pgCode(err)=="23505" { fail(w,409,"A supplier with this code or name already exists."); return }; if err!=nil { fail(w,500,"Couldn't save supplier."); return }
	a.audit(r.Context(),&p.TenantID,&p.UserID,"supplier.created","supplier",id,map[string]any{"code":in.Code,"name":in.Name},ip(r)); reply(w,201,map[string]string{"id":id})
}

type poLineInput struct {
	ItemKind string `json:"item_kind"`
	ProductID string `json:"product_id"`
	ProductCode string `json:"product_code"`
	ProductName string `json:"product_name"`
	Barcode string `json:"barcode"`
	Category string `json:"category"`
	Description string `json:"description"`
	TechnicalSpecifications string `json:"technical_specifications"`
	Unit string `json:"unit"`
	OrderedQuantity float64 `json:"ordered_quantity"`
	UnitPricePaise int64 `json:"unit_price_paise"`
	DiscountPercent float64 `json:"discount_percent"`
	DiscountPaise int64 `json:"discount_paise"`
	TaxType string `json:"tax_type"`
	TaxRate float64 `json:"tax_rate"`
	AdditionalChargesPaise int64 `json:"additional_charges_paise"`
	ExpectedDeliveryDate string `json:"expected_delivery_date"`
	DeliveryWarehouseID string `json:"delivery_warehouse_id"`
	ItemRemarks string `json:"item_remarks"`
}

type poInput struct {
	PODate string `json:"po_date"`; POType string `json:"po_type"`
	RequisitionReference string `json:"requisition_reference"`; RFQReference string `json:"rfq_reference"`; QuotationReference string `json:"quotation_reference"`
	CompanyName string `json:"company_name"`; BusinessUnit string `json:"business_unit"`; Department string `json:"department"`; PurchaseLocation string `json:"purchase_location"`
	DeliveryWarehouseID string `json:"delivery_warehouse_id"`; BuyerName string `json:"buyer_name"`; Priority string `json:"priority"`; ExpectedDeliveryDate string `json:"expected_delivery_date"`
	Currency string `json:"currency"`; ExchangeRate float64 `json:"exchange_rate"`; InternalReference string `json:"internal_reference"`; Remarks string `json:"remarks"`
	SupplierID string `json:"supplier_id"`; VendorReference string `json:"vendor_reference"`; BillingAddress string `json:"billing_address"`; ShippingAddress string `json:"shipping_address"`
	DeliveryMethod string `json:"delivery_method"`; ShippingInstructions string `json:"shipping_instructions"`; TransporterName string `json:"transporter_name"`; VehicleNumber string `json:"vehicle_number"`; TrackingNumber string `json:"tracking_number"`; ConsignmentNumber string `json:"consignment_number"`; FreightResponsibility string `json:"freight_responsibility"`; DeliveryContact string `json:"delivery_contact"`; DeliveryRemarks string `json:"delivery_remarks"`
	PaymentTerms string `json:"payment_terms"`; DeliveryTerms string `json:"delivery_terms"`; WarrantyTerms string `json:"warranty_terms"`; ReturnPolicy string `json:"return_policy"`; CancellationTerms string `json:"cancellation_terms"`; QualityInspectionRequired bool `json:"quality_inspection_required"`; LateDeliveryPenalty string `json:"late_delivery_penalty"`; SpecialInstructions string `json:"special_instructions"`
	DocumentDiscountPaise int64 `json:"document_discount_paise"`; FreightPaise int64 `json:"freight_paise"`; PackagingPaise int64 `json:"packaging_paise"`; InsurancePaise int64 `json:"insurance_paise"`; OtherChargesPaise int64 `json:"other_charges_paise"`; RoundOffPaise int64 `json:"round_off_paise"`; AdvancePaise int64 `json:"advance_paise"`
	Submit bool `json:"submit"`; Lines []poLineInput `json:"items"`
}

type calculatedLine struct { Input poLineInput; ProductID any; Code,Name,Barcode,Category,Unit string; Gross,Discount,AllocatedDiscount,Tax,Additional,Subtotal,Total int64; TaxType string; TaxRate float64; ExpectedDate any; WarehouseID any }
func optionalDate(s string) (any,error) { s=strings.TrimSpace(s); if s=="" { return nil,nil }; t,e:=time.Parse("2006-01-02",s); if e!=nil{return nil,e}; return t,nil }
func calcPO(in poInput) ([]calculatedLine,map[string]int64,error) {
	if len(in.Lines)==0 || len(in.Lines)>200 { return nil,nil,errors.New("Add between 1 and 200 purchase order lines.") }
	if in.POType=="" { in.POType="Standard" }; if in.Priority=="" { in.Priority="Normal" }; if in.Currency=="" { in.Currency="INR" }; if in.ExchangeRate==0 { in.ExchangeRate=1 }
	if in.Currency=="" || len(in.Currency)!=3 || in.ExchangeRate<=0 || math.IsNaN(in.ExchangeRate) || math.IsInf(in.ExchangeRate,0) { return nil,nil,errors.New("Enter a valid three-letter currency and positive exchange rate.") }
	for _,n:=range []int64{in.DocumentDiscountPaise,in.FreightPaise,in.PackagingPaise,in.InsurancePaise,in.OtherChargesPaise,in.AdvancePaise} { if n<0 { return nil,nil,errors.New("Financial amounts cannot be negative.") } }
	lines:=make([]calculatedLine,0,len(in.Lines)); var grossTotal,lineDiscountTotal,baseTotal,taxTotal,cgst,sgst,igst int64
	for _,line:=range in.Lines {
		if line.ItemKind=="" { line.ItemKind="Product" }; if line.ItemKind!="Product" && line.ItemKind!="Service" && line.ItemKind!="Non-catalogue" { return nil,nil,errors.New("Choose Product, Service or Non-catalogue for each line.") }
		if line.OrderedQuantity<=0 || math.IsNaN(line.OrderedQuantity) || math.IsInf(line.OrderedQuantity,0) || line.UnitPricePaise<0 || line.DiscountPaise<0 || line.AdditionalChargesPaise<0 || line.DiscountPercent<0 || line.DiscountPercent>100 || line.TaxRate<0 || line.TaxRate>100 { return nil,nil,errors.New("Check each line's quantity, price, discount and tax values.") }
		if strings.TrimSpace(line.Unit)=="" { return nil,nil,errors.New("Unit of measurement is required for every line.") }
		taxType:=line.TaxType; if taxType=="" { taxType="CGST_SGST" }; if taxType!="NONE" && taxType!="CGST_SGST" && taxType!="IGST" { return nil,nil,errors.New("Choose NONE, CGST_SGST or IGST for each line.") }
		expected,e:=optionalDate(line.ExpectedDeliveryDate); if e!=nil{return nil,nil,errors.New("Enter valid item delivery dates.")}; var wh any; if strings.TrimSpace(line.DeliveryWarehouseID)!="" { wh=strings.TrimSpace(line.DeliveryWarehouseID) }
		gross:=int64(math.Round(line.OrderedQuantity*float64(line.UnitPricePaise))); discount:=line.DiscountPaise; if discount==0 && line.DiscountPercent>0 { discount=int64(math.Round(float64(gross)*line.DiscountPercent/100)) }; if discount>gross { return nil,nil,errors.New("A line discount cannot exceed its subtotal.") }
		base:=gross-discount; lines=append(lines,calculatedLine{Input:line,Gross:gross,Discount:discount,Subtotal:base,Additional:line.AdditionalChargesPaise,TaxType:taxType,TaxRate:line.TaxRate,ExpectedDate:expected,WarehouseID:wh,Code:strings.TrimSpace(line.ProductCode),Name:strings.TrimSpace(line.ProductName),Barcode:strings.TrimSpace(line.Barcode),Category:strings.TrimSpace(line.Category),Unit:strings.TrimSpace(line.Unit)})
		grossTotal+=gross; lineDiscountTotal+=discount; baseTotal+=base
	}
	if in.DocumentDiscountPaise>baseTotal { return nil,nil,errors.New("Document discount cannot exceed the discounted subtotal.") }
	left:=in.DocumentDiscountPaise
	for i:=range lines { l:=&lines[i]; alloc:=int64(0); if baseTotal>0 { if i==len(lines)-1 { alloc=left } else { alloc=int64(math.Round(float64(in.DocumentDiscountPaise)*float64(l.Subtotal)/float64(baseTotal))); if alloc>left {alloc=left} } }; left-=alloc; l.AllocatedDiscount=alloc; taxable:=l.Subtotal-alloc; tax:=int64(0); if l.TaxType!="NONE" { tax=int64(math.Round(float64(taxable)*l.TaxRate/100)) }; l.Tax=tax; l.Total=taxable+tax+l.Additional; taxTotal+=tax; if l.TaxType=="IGST" {igst+=tax} else if l.TaxType=="CGST_SGST" { half:=tax/2; cgst+=half; sgst+=tax-half }; }
	taxable:=baseTotal-in.DocumentDiscountPaise; subtotal:=grossTotal-lineDiscountTotal
	grand:=taxable+taxTotal+in.FreightPaise+in.PackagingPaise+in.InsurancePaise+in.OtherChargesPaise+in.RoundOffPaise
	if grand<0 || in.AdvancePaise>grand { return nil,nil,errors.New("Advance payment cannot exceed the purchase order total.") }
	totals:=map[string]int64{"subtotal_paise":subtotal,"line_discount_paise":lineDiscountTotal,"document_discount_paise":in.DocumentDiscountPaise,"taxable_paise":taxable,"cgst_paise":cgst,"sgst_paise":sgst,"igst_paise":igst,"cess_paise":0,"freight_paise":in.FreightPaise,"packaging_paise":in.PackagingPaise,"insurance_paise":in.InsurancePaise,"other_charges_paise":in.OtherChargesPaise,"round_off_paise":in.RoundOffPaise,"grand_total_paise":grand,"advance_paise":in.AdvancePaise,"outstanding_paise":grand-in.AdvancePaise}
	return lines,totals,nil
}

func (a *app) createPurchaseOrder(w http.ResponseWriter,r *http.Request){a.savePurchaseOrder(w,r,"")}
func (a *app) updatePurchaseOrder(w http.ResponseWriter,r *http.Request){a.savePurchaseOrder(w,r,chi.URLParam(r,"id"))}
func (a *app) savePurchaseOrder(w http.ResponseWriter,r *http.Request,updateID string){
	p:=who(r); var in poInput; if json.NewDecoder(http.MaxBytesReader(w,r.Body,2<<20)).Decode(&in)!=nil{fail(w,400,"Invalid purchase order data.");return}
	poDate,e:=optionalDate(in.PODate); if e!=nil || poDate==nil{fail(w,422,"A valid PO date is required.");return}; if in.POType==""{in.POType="Standard"}; if in.Priority==""{in.Priority="Normal"}; if in.SupplierID==""{fail(w,422,"Select a supplier.");return}; if strings.TrimSpace(in.BuyerName)==""{in.BuyerName=""}
	if in.POType!="Standard"&&in.POType!="Service"&&in.POType!="Blanket"&&in.POType!="Contract"&&in.POType!="Emergency"{fail(w,422,"Choose a valid purchase order type.");return}; if in.Priority!="Low"&&in.Priority!="Normal"&&in.Priority!="High"&&in.Priority!="Urgent"{fail(w,422,"Choose a valid purchase priority.");return}
	expected,e:=optionalDate(in.ExpectedDeliveryDate);if e!=nil{fail(w,422,"Enter a valid expected delivery date.");return}; lines,totals,e:=calcPO(in);if e!=nil{fail(w,422,e.Error());return}; in.Currency=strings.ToUpper(strings.TrimSpace(in.Currency)); if in.Currency==""{in.Currency="INR"}; if in.ExchangeRate==0{in.ExchangeRate=1}
	status:="Draft";approval:="Draft";if in.Submit{status="Pending Approval";approval="Pending Approval"};var id,number string
	err:=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{
		var supplierID string;if err:=tx.QueryRow(r.Context(),`select id::text from suppliers where id=$1::uuid and tenant_id=$2::uuid and active and partner_type in ('Supplier','Both')`,in.SupplierID,p.TenantID).Scan(&supplierID);err!=nil{return errNotFound}
		for i:=range lines { l:=&lines[i]; if l.Input.ProductID!="" { var pid string;err:=tx.QueryRow(r.Context(),`select id::text,sku,name,coalesce(barcode,''),coalesce(category,''),unit from products where id=$1::uuid and tenant_id=$2::uuid and status='active'`,l.Input.ProductID,p.TenantID).Scan(&pid,&l.Code,&l.Name,&l.Barcode,&l.Category,&l.Unit);if err!=nil{return errNotFound};l.ProductID=pid } else if l.Input.ItemKind=="Product" { return errors.New("Select a Product Master item or choose Service / Non-catalogue.") } else { if l.Name=="" {return errors.New("Enter a name for each service or non-catalogue item.")}; if l.ProductID!=nil{return errors.New("Invalid product reference.")} }
			if l.WarehouseID!=nil { var one int;if err:=tx.QueryRow(r.Context(),`select 1 from warehouses where id=$1::uuid and tenant_id=$2::uuid and active`,l.WarehouseID,p.TenantID).Scan(&one);err!=nil{return errNotFound} }
		}
		if strings.TrimSpace(in.DeliveryWarehouseID)!="" {var one int;if err:=tx.QueryRow(r.Context(),`select 1 from warehouses where id=$1::uuid and tenant_id=$2::uuid and active`,in.DeliveryWarehouseID,p.TenantID).Scan(&one);err!=nil{return errNotFound}}
		if updateID=="" { yearDate,_:=time.Parse("2006-01-02",in.PODate);sequenceYear:=yearDate.Year();var seq int64;err:=tx.QueryRow(r.Context(),`insert into procurement_sequences(tenant_id,series,sequence_year,last_number) values($1::uuid,'PO',$2,1) on conflict(tenant_id,series,sequence_year) do update set last_number=procurement_sequences.last_number+1 returning last_number`,p.TenantID,sequenceYear).Scan(&seq);if err!=nil{return err};number=fmt.Sprintf("PO-%d-%06d",sequenceYear,seq); }
		if updateID!="" { var state string;if err:=tx.QueryRow(r.Context(),`select status from purchase_orders where id=$1::uuid and tenant_id=$2::uuid for update`,updateID,p.TenantID).Scan(&state);err!=nil{return errNotFound};if state!="Draft"{return errors.New("Only draft purchase orders can be edited.")};id=updateID
			if _,err:=tx.Exec(r.Context(),`insert into purchase_order_revisions(tenant_id,purchase_order_id,version,actor_id,snapshot,reason) select tenant_id,id,document_version,$3::uuid,jsonb_build_object('purchase_order',to_jsonb(p),'items',coalesce((select jsonb_agg(to_jsonb(i) order by line_number) from purchase_order_items i where i.purchase_order_id=p.id),'[]'::jsonb)),'Draft edited' from purchase_orders p where id=$1::uuid and tenant_id=$2::uuid`,id,p.TenantID,p.UserID);err!=nil{return err}
			_,err:=tx.Exec(r.Context(),`update purchase_orders set po_date=$3,po_type=$4,requisition_reference=$5,rfq_reference=$6,quotation_reference=$7,company_name=$8,business_unit=$9,department=$10,purchase_location=$11,delivery_warehouse_id=nullif($12,'')::uuid,buyer_name=$13,priority=$14,expected_delivery_date=$15,currency=$16,exchange_rate=$17,internal_reference=$18,remarks=$19,supplier_id=$20::uuid,vendor_reference=$21,billing_address=$22,shipping_address=$23,delivery_method=$24,shipping_instructions=$25,transporter_name=$26,vehicle_number=$27,tracking_number=$28,consignment_number=$29,freight_responsibility=$30,delivery_contact=$31,delivery_remarks=$32,payment_terms=$33,delivery_terms=$34,warranty_terms=$35,return_policy=$36,cancellation_terms=$37,quality_inspection_required=$38,late_delivery_penalty=$39,special_instructions=$40,subtotal_paise=$41,line_discount_paise=$42,document_discount_paise=$43,taxable_paise=$44,cgst_paise=$45,sgst_paise=$46,igst_paise=$47,cess_paise=$48,freight_paise=$49,packaging_paise=$50,insurance_paise=$51,other_charges_paise=$52,round_off_paise=$53,grand_total_paise=$54,advance_paise=$55,outstanding_paise=$56,status=$57,approval_status=$58,submitted_by=case when $59 then $2::uuid else null end,submitted_at=case when $59 then now() else null end,document_version=document_version+1,modified_by=$2::uuid,modified_at=now() where id=$1::uuid`,id,p.UserID,in.PODate,in.POType,in.RequisitionReference,in.RFQReference,in.QuotationReference,in.CompanyName,in.BusinessUnit,in.Department,in.PurchaseLocation,in.DeliveryWarehouseID,in.BuyerName,in.Priority,expected,in.Currency,in.ExchangeRate,in.InternalReference,in.Remarks,in.SupplierID,in.VendorReference,in.BillingAddress,in.ShippingAddress,in.DeliveryMethod,in.ShippingInstructions,in.TransporterName,in.VehicleNumber,in.TrackingNumber,in.ConsignmentNumber,in.FreightResponsibility,in.DeliveryContact,in.DeliveryRemarks,in.PaymentTerms,in.DeliveryTerms,in.WarrantyTerms,in.ReturnPolicy,in.CancellationTerms,in.QualityInspectionRequired,in.LateDeliveryPenalty,in.SpecialInstructions,totals["subtotal_paise"],totals["line_discount_paise"],totals["document_discount_paise"],totals["taxable_paise"],totals["cgst_paise"],totals["sgst_paise"],totals["igst_paise"],totals["cess_paise"],totals["freight_paise"],totals["packaging_paise"],totals["insurance_paise"],totals["other_charges_paise"],totals["round_off_paise"],totals["grand_total_paise"],totals["advance_paise"],totals["outstanding_paise"],status,approval,in.Submit);if err!=nil{return err};if _,err=tx.Exec(r.Context(),`delete from purchase_order_items where purchase_order_id=$1::uuid`,id);err!=nil{return err}
		} else { err:=tx.QueryRow(r.Context(),`insert into purchase_orders(tenant_id,po_number,po_date,po_type,requisition_reference,rfq_reference,quotation_reference,company_name,business_unit,department,purchase_location,delivery_warehouse_id,buyer_name,priority,expected_delivery_date,currency,exchange_rate,internal_reference,remarks,supplier_id,vendor_reference,billing_address,shipping_address,delivery_method,shipping_instructions,transporter_name,vehicle_number,tracking_number,consignment_number,freight_responsibility,delivery_contact,delivery_remarks,payment_terms,delivery_terms,warranty_terms,return_policy,cancellation_terms,quality_inspection_required,late_delivery_penalty,special_instructions,subtotal_paise,line_discount_paise,document_discount_paise,taxable_paise,cgst_paise,sgst_paise,igst_paise,cess_paise,freight_paise,packaging_paise,insurance_paise,other_charges_paise,round_off_paise,grand_total_paise,advance_paise,outstanding_paise,status,approval_status,created_by,modified_by,submitted_by,submitted_at) values($1::uuid,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,nullif($12,'')::uuid,$13,$14,$15,$16,$17,$18,$19,$20::uuid,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36,$37,$38,$39,$40,$41,$42,$43,$44,$45,$46,$47,$48,$49,$50,$51,$52,$53,$54,$55,$56,$57,$58,$59::uuid,$59::uuid,case when $60 then $59::uuid end,case when $60 then now() end) returning id::text`,p.TenantID,number,in.PODate,in.POType,in.RequisitionReference,in.RFQReference,in.QuotationReference,in.CompanyName,in.BusinessUnit,in.Department,in.PurchaseLocation,in.DeliveryWarehouseID,in.BuyerName,in.Priority,expected,in.Currency,in.ExchangeRate,in.InternalReference,in.Remarks,in.SupplierID,in.VendorReference,in.BillingAddress,in.ShippingAddress,in.DeliveryMethod,in.ShippingInstructions,in.TransporterName,in.VehicleNumber,in.TrackingNumber,in.ConsignmentNumber,in.FreightResponsibility,in.DeliveryContact,in.DeliveryRemarks,in.PaymentTerms,in.DeliveryTerms,in.WarrantyTerms,in.ReturnPolicy,in.CancellationTerms,in.QualityInspectionRequired,in.LateDeliveryPenalty,in.SpecialInstructions,totals["subtotal_paise"],totals["line_discount_paise"],totals["document_discount_paise"],totals["taxable_paise"],totals["cgst_paise"],totals["sgst_paise"],totals["igst_paise"],totals["cess_paise"],totals["freight_paise"],totals["packaging_paise"],totals["insurance_paise"],totals["other_charges_paise"],totals["round_off_paise"],totals["grand_total_paise"],totals["advance_paise"],totals["outstanding_paise"],status,approval,p.UserID,in.Submit).Scan(&id);if err!=nil{return err} }
		for i,l:=range lines { _,err:=tx.Exec(r.Context(),`insert into purchase_order_items(tenant_id,purchase_order_id,line_number,item_kind,product_id,product_code,product_name,barcode,category,description,technical_specifications,unit,ordered_quantity,unit_price_paise,discount_percent,discount_paise,document_discount_paise,tax_type,tax_rate,tax_paise,additional_charges_paise,line_subtotal_paise,line_total_paise,expected_delivery_date,delivery_warehouse_id,item_remarks) values($1::uuid,$2::uuid,$3,$4,nullif($5,'')::uuid,$6,$7,$8,$9,$10,$11,$12,$13::numeric,$14,$15::numeric,$16,$17,$18,$19::numeric,$20,$21,$22,$23,$24,nullif($25,'')::uuid,$26)`,p.TenantID,id,i+1,l.Input.ItemKind,l.Input.ProductID,l.Code,l.Name,l.Barcode,l.Category,l.Input.Description,l.Input.TechnicalSpecifications,l.Unit,l.Input.OrderedQuantity,l.Input.UnitPricePaise,l.Input.DiscountPercent,l.Discount,l.AllocatedDiscount,l.TaxType,l.TaxRate,l.Tax,l.Additional,l.Subtotal,l.Total,l.ExpectedDate,l.Input.DeliveryWarehouseID,l.Input.ItemRemarks);if err!=nil{return err} }
		if in.Submit { _,err:=tx.Exec(r.Context(),`insert into purchase_order_approvals(tenant_id,purchase_order_id,actor_id,action) values($1::uuid,$2::uuid,$3::uuid,'submitted')`,p.TenantID,id,p.UserID);return err }
		return nil
	})
	if err!=nil { if pgCode(err)=="23503"||errors.Is(err,errNotFound){fail(w,404,"Supplier, product or warehouse could not be found in this organization.");return};if pgCode(err)=="23505"{fail(w,409,"That purchase order number already exists.");return};if strings.Contains(err.Error(),"Only draft")||strings.Contains(err.Error(),"Select a Product")||strings.Contains(err.Error(),"Enter a name"){fail(w,422,err.Error());return};fail(w,500,"Couldn't save purchase order.");return }
	a.audit(r.Context(),&p.TenantID,&p.UserID,func()string{if updateID!=""{return "purchase_order.updated"};return "purchase_order.created"}(),"purchase_order",id,map[string]any{"po_number":number,"submitted":in.Submit,"grand_total_paise":totals["grand_total_paise"]},ip(r))
	if updateID!="" { number=""; _=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{return tx.QueryRow(r.Context(),`select po_number from purchase_orders where id=$1::uuid`,id).Scan(&number)}) }
	reply(w,201,map[string]string{"id":id,"po_number":number})
}

type poListItem struct { ID string `json:"id"`; Number string `json:"po_number"`; Supplier string `json:"supplier_name"`; SupplierID string `json:"supplier_id"`; Date string `json:"po_date"`; Expected *string `json:"expected_delivery_date"`; Currency string `json:"currency"`; Total int64 `json:"grand_total_paise"`; Approval string `json:"approval_status"`; Status string `json:"status"`; Department string `json:"department"`; Priority string `json:"priority"`; ItemCount int `json:"item_count"` }
func (a *app) listPurchaseOrders(w http.ResponseWriter,r *http.Request){p:=who(r);q,pat,limit,off:=paging(r);status:=r.URL.Query().Get("status");date:=r.URL.Query().Get("date");supplierID:=r.URL.Query().Get("supplier_id");items:=[]poListItem{};total:=0
	err:=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{rows,err:=tx.Query(r.Context(),`select po.id::text,po.po_number,s.name,s.id::text,po.po_date::text,po.expected_delivery_date::text,po.currency,po.grand_total_paise,po.approval_status,po.status,po.department,po.priority,(select count(*)::int from purchase_order_items i where i.purchase_order_id=po.id),count(*) over() from purchase_orders po join suppliers s on s.id=po.supplier_id where po.tenant_id=$1::uuid and ($2='' or po.po_number ilike $3 or s.name ilike $3) and ($4='' or po.status=$4) and ($5='' or po.po_date=$5::date) and ($6='' or po.supplier_id=$6::uuid) order by po.po_date desc,po.created_at desc limit $7 offset $8`,p.TenantID,q,pat,status,date,supplierID,limit,off);if err!=nil{return err};defer rows.Close();for rows.Next(){var x poListItem;if err:=rows.Scan(&x.ID,&x.Number,&x.Supplier,&x.SupplierID,&x.Date,&x.Expected,&x.Currency,&x.Total,&x.Approval,&x.Status,&x.Department,&x.Priority,&x.ItemCount,&total);err!=nil{return err};items=append(items,x)};return rows.Err()})
	if err!=nil{fail(w,500,"Couldn't load purchase orders.");return};reply(w,200,map[string]any{"items":items,"total":total})}

func (a *app) purchaseOrderSummary(w http.ResponseWriter,r *http.Request){p:=who(r);out:=map[string]any{};err:=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{rows,err:=tx.Query(r.Context(),`select status,count(*)::int,coalesce(sum(grand_total_paise),0)::bigint from purchase_orders where tenant_id=$1::uuid group by status`,p.TenantID);if err!=nil{return err};defer rows.Close();counts:=map[string]int{};var totalOrders,pending int;var totalValue int64;for rows.Next(){var s string;var n int;var v int64;if err:=rows.Scan(&s,&n,&v);err!=nil{return err};counts[s]=n;totalOrders+=n;totalValue+=v;if s=="Pending Approval"{pending=n}};out=map[string]any{"total_orders":totalOrders,"total_value_paise":totalValue,"pending_approval":pending,"by_status":counts};return rows.Err()});if err!=nil{fail(w,500,"Couldn't load procurement summary.");return};reply(w,200,out)}

func (a *app) getPurchaseOrder(w http.ResponseWriter,r *http.Request){p:=who(r);id:=chi.URLParam(r,"id");var raw []byte;err:=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{return tx.QueryRow(r.Context(),`select jsonb_build_object('purchase_order',to_jsonb(po),'supplier',to_jsonb(s),'items',coalesce((select jsonb_agg(to_jsonb(i) order by i.line_number) from purchase_order_items i where i.purchase_order_id=po.id),'[]'::jsonb),'approvals',coalesce((select jsonb_agg(to_jsonb(ev) order by ev.created_at) from purchase_order_approvals ev where ev.purchase_order_id=po.id),'[]'::jsonb),'revisions',coalesce((select jsonb_agg(to_jsonb(rv) order by rv.version) from purchase_order_revisions rv where rv.purchase_order_id=po.id),'[]'::jsonb)) from purchase_orders po join suppliers s on s.id=po.supplier_id where po.id=$1::uuid and po.tenant_id=$2::uuid`,id,p.TenantID).Scan(&raw)});if errors.Is(err,pgx.ErrNoRows){fail(w,404,"Purchase order not found.");return};if err!=nil{fail(w,500,"Couldn't load purchase order.");return};w.Header().Set("Content-Type","application/json");w.WriteHeader(200);_,_=w.Write(raw)}

func (a *app) submitPurchaseOrder(w http.ResponseWriter,r *http.Request){a.poTransition(w,r,"submit")}
func (a *app) approvePurchaseOrder(w http.ResponseWriter,r *http.Request){a.poTransition(w,r,"approve")}
func (a *app) rejectPurchaseOrder(w http.ResponseWriter,r *http.Request){a.poTransition(w,r,"reject")}
func (a *app) sendPurchaseOrder(w http.ResponseWriter,r *http.Request){a.poTransition(w,r,"send")}
func (a *app) poTransition(w http.ResponseWriter,r *http.Request,action string){p:=who(r);id:=chi.URLParam(r,"id");var in struct{Remarks string `json:"remarks"`;Reason string `json:"reason"`};if r.Body!=nil&&r.ContentLength!=0{_ = json.NewDecoder(http.MaxBytesReader(w,r.Body,8192)).Decode(&in)}
	var oldStatus,newStatus,approval string;event:=action;err:=a.tx(r.Context(),p.TenantID,func(tx pgx.Tx)error{if err:=tx.QueryRow(r.Context(),`select status,approval_status from purchase_orders where id=$1::uuid and tenant_id=$2::uuid for update`,id,p.TenantID).Scan(&oldStatus,&approval);err!=nil{return errNotFound}
		switch action{case "submit":if oldStatus!="Draft"{return errors.New("Only drafts can be submitted.")};newStatus="Pending Approval";approval="Pending Approval";event="submitted"
		case "approve":if oldStatus!="Pending Approval"{return errors.New("Only pending purchase orders can be approved.")};newStatus="Approved";approval="Approved";event="approved"
		case "reject":if oldStatus!="Pending Approval"{return errors.New("Only pending purchase orders can be rejected.")};if strings.TrimSpace(in.Reason)==""{return errors.New("A rejection reason is required.")};newStatus="Rejected";approval="Rejected";event="rejected"
		case "send":if oldStatus!="Approved"{return errors.New("Only approved purchase orders can be sent.")};newStatus="Sent to Vendor";event="sent"
		default:return errors.New("Unsupported status transition.")}
		_,err:=tx.Exec(r.Context(),`update purchase_orders set status=$3,approval_status=$4,submitted_by=case when $5='submit' then $6::uuid else submitted_by end,submitted_at=case when $5='submit' then now() else submitted_at end,approved_by=case when $5='approve' then $6::uuid else approved_by end,approved_at=case when $5='approve' then now() else approved_at end,approval_remarks=case when $5='approve' then $7 else approval_remarks end,rejected_by=case when $5='reject' then $6::uuid else rejected_by end,rejection_reason=case when $5='reject' then $8 else rejection_reason end,modified_by=$6::uuid,modified_at=now() where id=$1::uuid and tenant_id=$2::uuid`,id,p.TenantID,newStatus,approval,action,p.UserID,in.Remarks,in.Reason);if err!=nil{return err};_,err=tx.Exec(r.Context(),`insert into purchase_order_approvals(tenant_id,purchase_order_id,actor_id,action,remarks) values($1::uuid,$2::uuid,$3::uuid,$4,$5)`,p.TenantID,id,p.UserID,event,func()string{if action=="reject"{return in.Reason};return in.Remarks}());return err})
	if err!=nil{if errors.Is(err,errNotFound){fail(w,404,"Purchase order not found.");return};if strings.Contains(err.Error(),"Only ")||strings.Contains(err.Error(),"required"){fail(w,409,err.Error());return};fail(w,500,"Couldn't update purchase order status.");return};a.audit(r.Context(),&p.TenantID,&p.UserID,"purchase_order."+event,"purchase_order",id,map[string]string{"from":oldStatus,"to":newStatus},ip(r));reply(w,200,map[string]string{"status":newStatus,"approval_status":approval})}

