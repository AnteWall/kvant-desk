import type { PerformancePeriod } from "@kvant-dev/avanza";
import { useSuspenseQuery } from "@tanstack/react-query";

import { PriceChart } from "@/components/common/price-chart";
import { portfolioChartQuery } from "@/lib/avanza/queries";
import { formatInteger, formatPercent } from "@/lib/format";
import { m } from "@/lib/i18n";

export type ChartMode = "return" | "value";

// The return series is in percent units.
const formatReturn = (v: number) => formatPercent(v / 100);

/** All accounts over `period`: return since the period start, or market value (incl. deposits). */
export function PortfolioChart({ period, mode }: { period: PerformancePeriod; mode: ChartMode }) {
  const { data } = useSuspenseQuery(portfolioChartQuery(period));
  const series = mode === "return" ? data.relativeSeries : data.valueSeries;
  if (series.length === 0)
    return <p className="text-muted-foreground">{m.portfolio.performance.noHistory}</p>;
  const chart = (
    <PriceChart
      points={series.map((p) => ({ timestamp: p.timestamp, value: p.performance.value }))}
      intraday={false}
      {...(mode === "return"
        ? { formatValue: formatReturn, valueLabel: m.common.return, previousClose: 0 }
        : { formatValue: formatInteger, valueLabel: m.common.value })}
    />
  );
  // The value series is your money; the return series is only a percentage.
  return mode === "value" ? <div className="sensitive h-full">{chart}</div> : chart;
}
