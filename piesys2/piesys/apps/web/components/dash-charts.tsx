"use client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
const SALES = [["Mon", 2.1], ["Tue", 2.8], ["Wed", 2.4], ["Thu", 3.1], ["Fri", 3.9], ["Sat", 4.6], ["Sun", 3.4]].map(([d, v]) => ({ d, v }));
const PB = [["Aug", 18, 22], ["Sep", 21, 24], ["Oct", 19, 26], ["Nov", 25, 29], ["Dec", 16, 12]].map(([m, p, s]) => ({ m, p, s }));
const tick = { fill: "rgb(var(--muted))", fontSize: 12 };
const tip = { contentStyle: { background: "rgb(var(--surface))", border: "1px solid rgb(var(--line))", borderRadius: 8, fontSize: 12 } };
const Box = ({ t, sub, children }: any) => (<div className="rounded-lg border border-line bg-surface p-4"><div className="text-sm font-medium">{t}</div><div className="mb-2 text-xs text-muted">{sub}</div><div className="h-52">{children}</div></div>);
export function DashCharts() {
  return (<div className="grid gap-3 lg:grid-cols-2">
    <Box t="Sales, last 7 days" sub="₹ lakh · sample data">
      <ResponsiveContainer><AreaChart data={SALES}><CartesianGrid stroke="rgb(var(--line))" vertical={false} /><XAxis dataKey="d" tick={tick} axisLine={false} tickLine={false} /><YAxis tick={tick} axisLine={false} tickLine={false} width={28} />
        <Tooltip {...tip} formatter={(v) => [`₹${v}L`, "Sales"]} /><Area dataKey="v" stroke="rgb(var(--orchid))" fill="rgb(var(--orchid))" fillOpacity={0.12} strokeWidth={2} /></AreaChart></ResponsiveContainer></Box>
    <Box t="Purchases vs sales" sub="₹ lakh per month · sample data">
      <ResponsiveContainer><BarChart data={PB}><CartesianGrid stroke="rgb(var(--line))" vertical={false} /><XAxis dataKey="m" tick={tick} axisLine={false} tickLine={false} /><YAxis tick={tick} axisLine={false} tickLine={false} width={28} />
        <Tooltip {...tip} /><Bar dataKey="p" name="Purchases" fill="rgb(var(--berry))" radius={[3, 3, 0, 0]} /><Bar dataKey="s" name="Sales" fill="rgb(var(--jade))" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></Box>
  </div>);
}
