import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { Change } from "@/components/common/change";
import { CountryFlag } from "@/components/common/country-flag";
import { Flash } from "@/components/common/flash";
import { InstrumentLogo } from "@/components/common/instrument-logo";
import { Skeleton } from "@/components/common/skeleton";
import { StatList } from "@/components/instrument/chart/stat-list";
import { ReturnsStrip } from "@/components/instrument/returns-strip";
import type { HeldPosition } from "@/components/instrument/use-position";
import {
  InstrumentKind,
  ReturnPeriod,
  periodReturns,
  type InstrumentInfo,
} from "@/lib/broker/model/instrument";
import { brokerQuoteQuery } from "@/lib/broker/queries";
import { formatCompact, formatInteger, formatPrice } from "@/lib/format";
import { m } from "@/lib/i18n";

const t = m.instrument.page;
const price = (v: number | undefined) => (v == null ? "–" : formatPrice(v));

/**
 * Who the instrument is, its price now, and one sentence on how it has done and what you own of
 * it. `actions` sit top right. Listed instruments tick with the live quote; funds show their NAV.
 */
export function InstrumentHeader({
  info,
  position,
  actions,
}: {
  info: InstrumentInfo;
  position: HeldPosition | undefined;
  actions: ReactNode;
}) {
  const fund = info.kind === InstrumentKind.Fund;
  const { data: quote } = useQuery({ ...brokerQuoteQuery(info.listing), enabled: !fund });
  const last = fund ? info.price?.value : quote?.last;
  const change = fund ? info.price?.changeRatio : quote?.changeRatio;
  const year = last ? periodReturns(last, info.closes, [ReturnPeriod.OneYear])[0] : undefined;
  const gain =
    position?.cost && position.cost.amount.gt(0)
      ? position.value.amount.div(position.cost.amount).toNumber() - 1
      : undefined;
  const listing = [info.name, info.listing.marketName, info.listing.currency]
    .filter(Boolean)
    .join(" · ");

  return (
    <header className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <InstrumentLogo isin={info.isin} name={info.name} className="size-11 rounded-lg" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold">{info.shortName}</h1>
            <CountryFlag code={info.listing.country} />
          </div>
          <p className="text-muted-foreground truncate">{listing}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          {!fund && !quote ? (
            <Skeleton className="h-12 w-48" />
          ) : (
            <p className="num text-5xl font-semibold tracking-tight">
              <Flash value={last ?? null}>
                {price(last)}{" "}
                <span className="text-muted-foreground text-xl">{info.listing.currency}</span>
              </Flash>
            </p>
          )}
          {change != null && <Change ratio={change} badge />}
          {quote && !quote.realTime && (
            <span className="text-muted-foreground text-xs">{m.instrument.chart.delayed}</span>
          )}
          {fund && info.price && (
            <span className="text-muted-foreground num text-xs">NAV {info.price.date}</span>
          )}
        </div>
        {(year || position) && (
          <p className="text-muted-foreground max-w-2xl text-lg leading-relaxed">
            {year && t.year(year.ratio >= 0, <Change key="year" ratio={year.ratio} />)}{" "}
            {position &&
              t.held(
                t.units(formatInteger(position.volume.toNumber())),
                <span key="value" className="num sensitive text-foreground font-medium">
                  {formatInteger(position.value.amount.toNumber())} {position.value.currency}
                </span>,
                gain == null ? null : <Change key="gain" ratio={gain} />,
              )}
          </p>
        )}
      </div>

      {quote && (
        <StatList
          stats={[
            { label: m.common.high, value: price(quote.high) },
            { label: m.common.low, value: price(quote.low) },
            {
              label: m.instrument.chart.avgPrice,
              value: price(quote.vwap),
              tip: m.instrument.chart.avgPriceTip,
            },
            {
              label: m.common.volume,
              tip: m.instrument.chart.volumeTip,
              value: quote.volume == null ? "–" : formatInteger(quote.volume),
            },
            {
              label: m.common.turnover,
              tip: m.instrument.chart.turnoverTip,
              value: quote.turnover == null ? "–" : formatCompact(quote.turnover),
            },
          ]}
        />
      )}
      {last != null && <ReturnsStrip last={last} closes={info.closes} />}
    </header>
  );
}
