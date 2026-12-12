"use client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

export type WarehousePin={id:string;code:string;name:string;lat:number;lng:number;address:string;manager:string;active:boolean;productCount:number;stockValue:number;capacity:number|null;phone:string;email:string;notes:string;demo?:boolean};
const safe=(value:unknown)=>String(value??"—").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const money=(paise:number)=>`₹${(paise/100).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
function popup(w:WarehousePin){const fields:[string,string][]=[["Warehouse code",w.code],["Warehouse ID",w.id],["Status",w.active?"Active":"Inactive"],["Address",w.address],["Manager",w.manager],["Products stocked",String(w.productCount)],["Stock value",money(w.stockValue)],["Capacity",w.capacity===null?"Not specified":`${w.capacity}%`],["Phone",w.phone],["Email",w.email],["Notes",w.notes],["Coordinates",`${w.lat.toFixed(5)}, ${w.lng.toFixed(5)}`]];return `<article style="min-width:250px;max-width:310px;font:13px/1.45 -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;color:#292431"><header style="padding-bottom:9px;border-bottom:1px solid #e9e5ed"><div style="font-size:16px;font-weight:700">${safe(w.name)}${w.demo?" <span style='font-size:10px;color:#8752b5'>DEMO</span>":""}</div><div style="margin-top:2px;color:#77717f">Warehouse details</div></header><dl style="display:grid;grid-template-columns:1fr auto;gap:6px 12px;margin:10px 0 0">${fields.map(([k,v])=>`<dt style="color:#77717f">${safe(k)}</dt><dd style="margin:0;text-align:right;font-weight:500;max-width:160px;overflow-wrap:anywhere">${safe(v||"—")}</dd>`).join("")}</dl></article>`}

export default function WarehouseMap({warehouses}:{warehouses:WarehousePin[]}){
 const host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!host.current)return;
  const map=L.map(host.current,{zoomControl:true,scrollWheelZoom:true,preferCanvas:true});
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap contributors"}).addTo(map);
  const points: L.LatLngExpression[]=[];
  warehouses.forEach(w=>{
   const icon=L.divIcon({className:"",iconSize:[32,42],iconAnchor:[16,39],html:`<svg width="32" height="42" viewBox="0 0 32 42" aria-hidden="true"><path d="M16 1C7.7 1 1 7.7 1 16c0 10.5 15 25 15 25s15-14.5 15-25C31 7.7 24.3 1 16 1Z" fill="${w.active?"#8752b5":"#817b88"}" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="5" fill="white"/></svg>`});
   const marker=L.marker([w.lat,w.lng],{icon,keyboard:true,title:w.name}).addTo(map).bindPopup(popup(w),{maxWidth:340,closeButton:true,autoPan:true});
   points.push([w.lat,w.lng]);
  });
  if(points.length===1)map.setView(points[0],12);else if(points.length>1)map.fitBounds(L.latLngBounds(points),{padding:[48,48],maxZoom:12});else map.setView([20.5937,78.9629],5);
  const t=setTimeout(()=>map.invalidateSize(),200);
  return()=>{clearTimeout(t);map.remove()};
 },[warehouses]);
 return <div ref={host} aria-label="Map of warehouses. Click a pin to view warehouse details." className="isolate h-[72vh] min-h-[560px] max-h-[860px] w-full overflow-hidden rounded-xl border border-line bg-line/20 shadow-sm"/>;
}
