import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";

import { AsyncBoundary } from "@/components/common/async-boundary";
import { Skeleton } from "@/components/common/skeleton";
import { Tile } from "@/components/portfolio/simple/tile";
import { usePortfolio } from "@/components/portfolio/use-portfolio";
import { fundAnalysisQuery } from "@/lib/avanza/queries";
import { InstrumentKind } from "@/lib/broker/model/instrument";
import { formatInteger, formatShare } from "@/lib/format";
import { m } from "@/lib/i18n";
import { healthChecks, type Check } from "@/lib/portfolio-health";

const dot = { ok: "bg-brand", note: "bg-warning", warn: "bg-destructive" } as const;
const t = m.portfolio.simple.health;

const text = (c: Check) => {
  const ok = c.status === "ok";
  switch (c.kind) {
    case "concentration":
      return t.concentration(ok, c.name, formatShare(c.share));
    case "spread":
      return t.spread(ok, c.count);
    case "cash":
      return t.cash(ok, formatShare(c.share));
    case "fees":
      return t.fees(formatInteger(c.amount), formatShare(c.share));
  }
};

/** A few traffic lights on how the money is spread: observations, not advice. */
export function HealthTile() {
  return (
    <Tile title={t.title} hint={t.hint} ask={m.portfolio.simple.ask.health}>
      <AsyncBoundary
        what={m.portfolio.page.loading}
        fallback={<Skeleton className="h-32 opacity-60" />}
      >
        <Checks />
      </AsyncBoundary>
    </Tile>
  );
}

function Checks() {
  const { holdings, cash } = usePortfolio();
  // Decoration: without fund data the fee row is left out.
  const funds = useQuery(fundAnalysisQuery);
  // Fees are in percent units; the product fee is the fund's total ongoing charge.
  const hasFunds = holdings.some(
    (h) => h.kind === InstrumentKind.Fund || h.kind === InstrumentKind.ETF,
  );
  const fundFees = !hasFunds
    ? undefined
    : funds.data?.fundViews.reduce(
        (sum, f) => sum + (f.marketValue * (f.productFee ?? f.managementFee ?? 0)) / 100,
        0,
      );
  const checks = healthChecks({ holdings, cash, fundFees });
  return (
    <ul className="flex flex-col gap-3">
      {checks.map((c) => (
        <li key={c.kind} className="flex items-center gap-3">
          <span aria-hidden className={cn("size-2 shrink-0 rounded-full", dot[c.status])} />
          <span className="sensitive">{text(c)}</span>
        </li>
      ))}
    </ul>
  );
}
