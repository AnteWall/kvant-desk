import { cn } from "@/lib/utils";

/** KvantDesk mark: a rising line standing on a desk. Source: src-tauri/icons/logo.svg. */
export function AppLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-5 shrink-0", className)}>
      <rect width="32" height="32" rx="7.5" className="fill-brand" />
      <g className="fill-card stroke-card">
        <polyline
          points="7,19.5 12.5,14 17,17.5 24,9.5"
          fill="none"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="9.5" r="2.4" stroke="none" />
        <rect x="5" y="24" width="22" height="2" rx="1" stroke="none" />
      </g>
    </svg>
  );
}
