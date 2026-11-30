import { useQuery } from "@tanstack/react-query";

import { AsyncBoundary } from "@/components/common/async-boundary";
import { Skeleton } from "@/components/common/skeleton";
import { Tile } from "@/components/portfolio/simple/tile";
import { useHoldings } from "@/components/portfolio/use-holdings";
import { usePortfolio } from "@/components/portfolio/use-portfolio";
import {
  newsCalendarQuery,
  paidDividendsQuery,
  upcomingDividendsQuery,
} from "@/lib/avanza/queries";
import { formatAs, formatInteger } from "@/lib/format";
import { m } from "@/lib/i18n";
import { forecastIncome } from "@/lib/income";
import { calendarEvents, stockholmToday } from "@/lib/news";
import { stockholmDay } from "@/lib/snapshots";

const DAY = 86_400_000;

/** Dividends due in the next three months, and reports and ex-dates in the next two weeks. */
export function ComingTile() {
  return (
    <Tile title={m.portfolio.simple.coming.title} ask={m.portfolio.simple.ask.coming}>
      <AsyncBoundary
        what={m.portfolio.page.loading}
        fallback={<Skeleton className="h-40 opacity-60" />}
      >
        <Coming />
      </AsyncBoundary>
    </Tile>
  );
}

function Coming() {
  const { holdings: inView } = usePortfolio();
  // ponytail: dividends come from Avanza's holdings, like the income forecast (all accounts);
  // move them onto the broker model with Analysis.
  const { holdings } = useHoldings();
  const upcoming = useQuery(upcomingDividendsQuery);
  const paid = useQuery(paidDividendsQuery);
  const calendar = useQuery(newsCalendarQuery);
  const dividends =
    upcoming.data && paid.data
      ? forecastIncome(holdings, upcoming.data, paid.data, stockholmDay())
          .months.slice(0, 3)
          .reduce((s, x) => s + x.announced + x.estimated, 0)
      : undefined;
  // Reports and ex-dates of what's in view, the next two weeks.
  const today = stockholmToday();
  const horizon = new Date(Date.parse(today) + 14 * DAY).toISOString().slice(0, 10);
  const held = new Set(inView.map((h) => h.orderbookId));
  const events = calendar.data
    ? calendarEvents(calendar.data)
        .filter((e) => held.has(e.orderbookId) && e.date >= today && e.date <= horizon)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 4)
    : undefined;
  return (
    <>
      <div className="flex flex-col gap-1">
        <span className="text-muted-foreground text-xs">{m.portfolio.simple.coming.dividends}</span>
        {dividends == null ? (
          <Skeleton className="h-8 w-32 opacity-60" />
        ) : dividends < 1 ? (
          <p className="text-muted-foreground">{m.portfolio.simple.coming.noDividends}</p>
        ) : (
          <p className="num sensitive text-2xl font-semibold">{formatInteger(dividends)} SEK</p>
        )}
      </div>
      {!events ? (
        <Skeleton className="h-24 w-full opacity-60" />
      ) : events.length === 0 ? (
        <p className="text-muted-foreground">{m.portfolio.simple.coming.nothing}</p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {events.map((e) => (
            <li key={e.key} className="flex items-baseline gap-3">
              <span className="num text-muted-foreground w-14 shrink-0 text-xs">
                {formatAs(e.date, "d MMM")}
              </span>
              <span className="min-w-0 flex-1 truncate">{e.name}</span>
              <span className="text-muted-foreground shrink-0 text-xs">{e.what}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
