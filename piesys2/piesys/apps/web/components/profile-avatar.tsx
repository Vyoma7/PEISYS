import { UserRound } from "lucide-react";

export function ProfileAvatar({ name, size = "md", className = "" }: { name?: string | null; size?: "sm" | "md" | "lg"; className?: string }) {
  const initials = (name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
  const dimensions = size === "sm" ? "size-7 text-[10px]" : size === "lg" ? "size-12 text-sm" : "size-9 text-xs";
  return <span aria-label={name ? `${name} profile avatar` : "Profile avatar"} className={`inline-grid shrink-0 place-items-center rounded-full bg-orchid/10 font-semibold text-orchid ring-1 ring-orchid/20 ${dimensions} ${className}`}>
    {initials || <UserRound className={size === "lg" ? "size-5" : "size-4"} aria-hidden="true" />}
  </span>;
}
