import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { useState } from "react";

import { AsyncBoundary } from "@/components/common/async-boundary";
import { Change } from "@/components/common/change";
import { Flash } from "@/components/common/flash";
import { InfoTip } from "@/components/common/info-tip";
import { Segmented } from "@/components/common/segmented";
import { SignedAmount } from "@/components/common/signed-amount";
import { Skeleton } from "@/components/common/skeleton";
import { PerformanceChart } from "@/components/portfolio/performance-chart";
import { AskWhy } from "@/components/portfolio/simple/tile";
import { usePortfolio } from "@/components/portfolio/use-portfolio";
import { alignTo, Period, putInSeries, resultOf } from "@/lib/broker/development";
import { brokerDevelopmentQuery } from "@/lib/broker/queries";
import { formatInteger } from "@/lib/format";
import { m } from "@/lib/i18n";
import { baseCurrency, totals } from "@/lib/portfolio";

const periods = m.portfolio.periods;
const ranges = [
  { label: periods.oneMonth, value: Period.OneMonth },
  { label: periods.thisYear, value: Period.ThisYear },
  { label: periods.oneYear, value: Period.OneYear },
  { label: periods.fiveYears, value: Period.FiveYears },
  { label: periods.all, value: Period.All },
];

/** The big number, one sentence on how it went, and what it's worth against what went in. */
export function OverviewTile() {
  const [period, setPeriod] = useState<Period>(Period.ThisYear);
  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center gap-3">
        <span className="text-brand text-xs font-semibold tracking-wider uppercase">
          {m.portfolio.overview.totalValue}
        </span>
        <AskWhy prompt={m.portfolio.simple.ask.overview(m.portfolio.simple.periods[period]!)} />
        <span className="ml-auto" />
        <Segmented
          label={m.portfolio.performance.range}
          numeric
          options={ranges}
          value={period}
          onChange={setPeriod}
        />
      </header>
      <AsyncBoundary
        what={m.portfolio.page.loading}
        fallback={<Skeleton className="h-72 w-full opacity-60" />}
      >
        <Overview period={period} />
      </AsyncBoundary>
    </section>
  );
}

function Overview({ period }: { period: Period }) {
  const { holdings, cash, accountsInView } = usePortfolio();
  const total = totals(holdings).value + cash;
  const { data, isPlaceholderData } = useQuery({
    ...brokerDevelopmentQuery(period, accountsInView),
    placeholderData: keepPreviousData,
  });
  const result = data && resultOf(data);
  const putIn = data ? putInSeries(data) : undefined;
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(18rem,auto)_1fr]">
      <div className="flex flex-col gap-4">
        <p className="num sensitive text-5xl font-semibold tracking-tight">
          <Flash value={total}>
            {formatInteger(total)}{" "}
            <span className="text-muted-foreground text-xl">{baseCurrency}</span>
          </Flash>
        </p>
        {result && (
          <p
            className={cn(
              "text-muted-foreground max-w-sm text-lg leading-relaxed transition-opacity duration-200 ease-out-quint",
              isPlaceholderData && "opacity-50",
            )}
          >
            {m.portfolio.simple.grew(
              result.absolute >= 0,
              <Change key="share" ratio={result.relative / 100} className="text-base" />,
              <SignedAmount
                key="amount"
                value={result.absolute}
                className="sensitive text-foreground font-medium"
              />,
              m.portfolio.simple.periods[period]!,
            )}
          </p>
        )}
        <dl className="text-muted-foreground mt-2 flex flex-col gap-1.5 text-xs">
          <div className="flex items-center gap-2">
            <span aria-hidden className="bg-brand h-0.5 w-4 rounded-full" />
            <dt>{m.common.value}</dt>
          </div>
          <div className="flex items-center gap-2">
            <span aria-hidden className="border-muted-foreground w-4 border-t-2 border-dashed" />
            <dt>{m.portfolio.simple.putIn}</dt>
            <InfoTip label={m.portfolio.simple.putIn.toLowerCase()}>
              {m.portfolio.simple.putInHint}
            </InfoTip>
          </div>
        </dl>
      </div>
      <div
        className={cn(
          "sensitive h-64 min-w-0 transition-opacity duration-200 ease-out-quint",
          isPlaceholderData && "opacity-50",
        )}
      >
        {data && data.value.length > 0 ? (
          <PerformanceChart
            points={data.value}

            putIn={putIn}
            relative={alignTo(data.value, data.relative)}
          />
        ) : data === undefined ? (
          <Skeleton className="h-full w-full opacity-60" />
        ) : (
          <p className="text-muted-foreground">{m.portfolio.performance.noHistory}</p>
        )}
      </div>
    </div>
  );
}
