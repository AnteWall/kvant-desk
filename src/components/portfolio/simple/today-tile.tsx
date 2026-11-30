import { useNavigate } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { AsyncBoundary } from "@/components/common/async-boundary";
import { Change } from "@/components/common/change";
import { Flash } from "@/components/common/flash";
import { InstrumentLogo } from "@/components/common/instrument-logo";
import { SignedAmount } from "@/components/common/signed-amount";
import { Skeleton } from "@/components/common/skeleton";
import { Tile } from "@/components/portfolio/simple/tile";
import { usePortfolio } from "@/components/portfolio/use-portfolio";
import { Button } from "@/components/ui/button";
import { useFocusInstrument } from "@/components/workspace/use-focused-instrument";
import { avanzaType } from "@/lib/broker/avanza/map";
import { m } from "@/lib/i18n";
import { todayRatio, totals } from "@/lib/portfolio";

/**
 * Today's move for what's in view and the three holdings moving most. Live, and scoped like the
 * rest of the page; catching up since the last visit is Home's job, one click away.
 */
export function TodayTile() {
  const navigate = useNavigate();
  return (
    <Tile
      title={m.portfolio.periods.today}
      ask={m.portfolio.simple.ask.today}
      actions={
        <Button variant="outline" size="xs" onClick={() => void navigate({ to: "/briefing" })}>
          {m.portfolio.simple.today.sinceVisit}
          <ChevronRight />
        </Button>
      }
    >
      <AsyncBoundary
        what={m.portfolio.page.loading}
        fallback={<Skeleton className="h-32 opacity-60" />}
      >
        <Today />
      </AsyncBoundary>
    </Tile>
  );
}

function Today() {
  const { holdings } = usePortfolio();
  const focus = useFocusInstrument();
  const { value, today } = totals(holdings);
  const movers = holdings
    .map((h) => ({ h, ratio: todayRatio(h) }))
    // Under half a percent isn't a move worth naming.
    .filter((x) => Math.abs(x.ratio) >= 0.005)
    .sort((a, b) => Math.abs(b.ratio) - Math.abs(a.ratio))
    .slice(0, 3);
  return (
    <>
      <p className="flex items-baseline gap-2 text-2xl font-semibold">
        <Flash value={today}>
          <SignedAmount value={today} className="sensitive" />
        </Flash>
        <Change ratio={todayRatio({ value, today })} className="text-sm" />
      </p>
      {movers.length === 0 ? (
        <p className="text-muted-foreground">{m.portfolio.simple.today.calm}</p>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {movers.map(({ h, ratio }) => (
            <li key={h.key}>
              <button
                type="button"
                disabled={!h.orderbookId}
                onClick={() => h.orderbookId && focus(h.orderbookId, avanzaType(h.kind))}
                title={m.briefing.openInWorkspace}
                className="enabled:hover:bg-muted/60 focus-visible:bg-muted ease-out-quint flex h-10 w-full items-center gap-3 rounded-md px-2 text-left transition-colors duration-150 outline-none enabled:cursor-pointer"
              >
                <InstrumentLogo isin={h.isin} name={h.name} className="size-6" />
                <span className="min-w-0 flex-1 truncate">{h.name}</span>
                <Change ratio={ratio} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
