import "./globals.css";
import type { ReactNode } from "react";
export const metadata = { title: "PIESYS" };
export default function Root({ children }: { children: ReactNode }) {
  return (<html lang="en" suppressHydrationWarning><head>
    <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.theme==='dark'||(!localStorage.theme&&matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.classList.add('dark')}catch(e){}` }} />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" />
  </head><body>{children}</body></html>);
}
