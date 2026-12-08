"use client";
import { useEffect } from "react";
import { X } from "lucide-react";
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  return (<>
    <div className={`fixed inset-0 z-30 bg-black/30 transition-opacity duration-200 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={onClose} />
    <aside role="dialog" aria-label={title} aria-hidden={!open} className={`no-print fixed right-0 top-0 z-40 flex h-dvh w-[26rem] max-w-full flex-col border-l border-line bg-surface transition-transform duration-200 ease-out ${open ? "translate-x-0" : "translate-x-full"}`}>
      <div className="flex items-center justify-between border-b border-line p-4"><h2 className="text-base font-semibold">{title}</h2><button aria-label="Close" onClick={onClose} className="rounded-md p-1 text-muted hover:bg-line/50"><X className="size-4" /></button></div>
      <div className="no-scrollbar flex-1 overflow-y-auto p-4">{open && children}</div></aside></>);
}
