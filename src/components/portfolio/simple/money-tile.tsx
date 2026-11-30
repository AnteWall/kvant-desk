import { ChevronRight } from "lucide-react";
import { useState } from "react";

import { AsyncBoundary } from "@/components/common/async-boundary";
import { CountryFlag } from "@/components/common/country-flag";
import { Skeleton } from "@/components/common/skeleton";
import { palette } from "@/components/portfolio/allocation/allocation-table";
import { AllocationDialog } from "@/components/portfolio/simple/allocation-dialog";
import { Tile } from "@/components/portfolio/simple/tile";
import { usePortfolio, type PortfolioFilter } from "@/components/portfolio/use-portfolio";
import { Button } from "@/components/ui/button";
import { lookThrough, slices, unclassified } from "@/lib/avanza/portfolio";
import { formatInteger, formatShare } from "@/lib/format";
import { m } from "@/lib/i18n";

/**
 * One bar of what the money is in (stocks, funds, cash…) and the countries it mostly sits in;
 * Details opens every other way of slicing it.
 */
export function MoneyTile({ onFilter }: { onFilter: (filter: PortfolioFilter) => void }) {
  const [details, setDetails] = useState(false);
  return (
    <Tile
      title={m.portfolio.simple.money.title}
      ask={m.portfolio.simple.ask.money}
      className="lg:col-span-3"
      actions={
        <Button variant="outline" size="xs" onClick={() => setDetails(true)}>
          {m.portfolio.simple.money.details}
          <ChevronRight />
        </Button>
      }
    >
      <AllocationDialog open={details} onClose={() => setDetails(false)} onFilter={onFilter} />
      <AsyncBoundary
        what={m.portfolio.page.loading}
        fallback={<Skeleton className="h-32 opacity-60" />}
      >
        <Money />
      </AsyncBoundary>
    </Tile>
  );
}

function Money() {
  const { holdings, cash, lookThroughs, lookThroughsPending } = usePortfolio();
  const kinds = slices([
    ...holdings.map((h) => ({ key: h.kind, name: m.portfolio.kinds[h.kind], value: h.value })),
    { key: "cash", name: m.common.cash, value: cash },
  ]);
  const countries = lookThroughsPending
    ? []
    : lookThrough(holdings, (h) => lookThroughs.get(h.key)?.countries)
        // Countries only: "Other" buckets from fund reports have no code.
        .filter((s) => s.key !== unclassified && s.code)
        .slice(0, 4);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex h-3 overflow-hidden rounded-full">
        {kinds.map((s, i) => (
          <span
            key={s.key}
            title={`${s.name} ${formatShare(s.share)}`}
            style={{ width: `${s.share * 100}%`, background: palette[i % palette.length] }}
          />
        ))}
      </div>
      <ul className="grid gap-x-12 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {kinds.map((s, i) => (
          <li key={s.key} className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full"
              style={{ background: palette[i % palette.length] }}
            />
            <span className="min-w-0 flex-1 truncate">{s.name}</span>
            <span className="num font-medium">{formatShare(s.share)}</span>
            <span className="num sensitive text-muted-foreground w-20 text-right text-xs">
              {formatInteger(s.value)}
            </span>
          </li>
        ))}
      </ul>
      {countries.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="text-muted-foreground text-xs">
            {m.portfolio.simple.money.countries}
          </span>
          {countries.map((c) => (
            <span key={c.key} className="flex items-center gap-1.5">
              <CountryFlag code={c.code} />
              <span>{c.name}</span>
              <span className="num text-muted-foreground">{formatShare(c.share)}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
