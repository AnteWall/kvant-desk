import { cn } from "cn";
import { X } from "lucide-react";

import type { PortfolioFilter } from "@/components/portfolio/use-portfolio";
import { Button } from "@/components/ui/button";
import { m } from "@/lib/i18n";

/** The filters narrowing the page, each removable; "Clear filters" once there are several. */
export function FilterChips({
  filters,
  onChange,
  className,
}: {
  filters: readonly PortfolioFilter[];
  onChange: (filters: PortfolioFilter[]) => void;
  className?: string;
}) {
  if (filters.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-1 border-b px-3 py-1.5", className)}>
      {filters.map((f) => (
        <Button
          key={`${f.dimension}:${f.key}`}
          variant="outline"
          size="xs"
          // Grows in where the click put it.
          className="bg-accent text-brand border-brand/40 animate-in fade-in zoom-in-95 ease-out-quint duration-150"
          aria-label={m.portfolio.filters.remove(f.label)}
          onClick={() => onChange(filters.filter((x) => x !== f))}
        >
          <span className="text-muted-foreground">
            {m.portfolio.groupBy.dimensions[f.dimension]}
          </span>
          {f.label}
          <X />
        </Button>
      ))}
      {filters.length > 1 && (
        <Button
          variant="ghost"
          size="xs"
          className="text-muted-foreground"
          onClick={() => onChange([])}
        >
          {m.portfolio.filters.clear}
        </Button>
      )}
    </div>
  );
}
