"use client";
import { useEffect } from "react";
import { X } from "lucide-react";
export function Modal({ open, onClose, title, children, wide, extraWide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean; extraWide?: boolean }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [open, onClose]);
  return (<div aria-hidden={!open} className={`no-print fixed inset-0 z-50 grid place-items-center p-4 transition-opacity duration-200 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}>
    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
    <div role="dialog" aria-modal="true" aria-label={title} className={`relative flex max-h-[90dvh] w-full ${extraWide ? "max-w-5xl" : wide ? "max-w-3xl" : "max-w-lg"} flex-col rounded-xl border border-line bg-surface shadow-xl transition-transform duration-200 ease-out ${open ? "scale-100" : "scale-95"}`}>
      <div className="flex items-center justify-between border-b border-line px-5 py-3"><h2 className="text-base font-semibold">{title}</h2><button aria-label="Close" onClick={onClose} className="rounded-md p-1 text-muted hover:bg-line/50"><X className="size-4" /></button></div>
      <div className="no-scrollbar overflow-y-auto p-5">{open && children}</div></div></div>);
}
