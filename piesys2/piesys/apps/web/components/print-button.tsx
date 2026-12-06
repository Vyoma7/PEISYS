"use client";
import { Printer } from "lucide-react";
export function PrintButton() { return <button onClick={() => print()} className="no-print inline-flex items-center gap-1 rounded-md border border-line px-3 py-2 hover:bg-line/40"><Printer className="size-4" />Print</button>; }
