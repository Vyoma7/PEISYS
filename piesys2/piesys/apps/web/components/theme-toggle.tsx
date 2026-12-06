"use client";
import { Moon, Sun } from "lucide-react";
export function ThemeToggle() {
  const flip = () => { const d = document.documentElement.classList.toggle("dark"); localStorage.setItem("theme", d ? "dark" : "light"); };
  return <button onClick={flip} aria-label="Toggle theme" className="rounded-md p-2 text-muted hover:bg-line/50"><Sun className="hidden size-4 dark:block" /><Moon className="size-4 dark:hidden" /></button>;
}
