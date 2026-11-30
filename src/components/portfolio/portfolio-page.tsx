import { useRef, useState } from "react";

import { ComingTile } from "@/components/portfolio/simple/coming-tile";
import { HealthTile } from "@/components/portfolio/simple/health-tile";
import { HoldingsList } from "@/components/portfolio/simple/holdings-list";
import { MoneyTile } from "@/components/portfolio/simple/money-tile";
import { OverviewTile } from "@/components/portfolio/simple/overview-tile";
import { TodayTile } from "@/components/portfolio/simple/today-tile";
import type { PortfolioFilter } from "@/components/portfolio/use-portfolio";

/**
 * What you hold across accounts and brokers: how it's going in one sentence, today's move,
 * what's coming, a health check, where the money is (every breakdown in a dialog) and every
 * holding. Read like Home: one scrolling surface, a headline, then chapters separated by
 * whitespace and a hairline rather than boxes. The scope picker in the top bar sets what's in
 * view; a picked slice narrows the holdings.
 */
export function PortfolioPage() {
  const [filters, setFilters] = useState<PortfolioFilter[]>([]);
  const holdings = useRef<HTMLDivElement>(null);
  const filter = (f: PortfolioFilter) => {
    setFilters([f]);
    holdings.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <div className="bg-card h-full overflow-y-auto rounded-md border">
      <div className="mx-auto flex max-w-6xl flex-col gap-16 px-10 py-10">
        <OverviewTile />
        <div className="grid gap-x-12 gap-y-16 lg:grid-cols-3">
          <TodayTile />
          <ComingTile />
          <HealthTile />
          <MoneyTile onFilter={filter} />
        </div>
        <div ref={holdings} className="scroll-mt-10">
          <HoldingsList filters={filters} onFilters={setFilters} />
        </div>
      </div>
    </div>
  );
}
