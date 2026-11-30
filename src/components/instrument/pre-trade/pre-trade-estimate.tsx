import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { cn } from "cn";

import { type Focus } from "@/components/instrument/use-instrument";
import { OrderSide } from "@/lib/avanza/codes";
import { estimateFill } from "@/lib/avanza/fill-estimate";
import { tickAt } from "@/lib/avanza/links";
import { holding } from "@/lib/avanza/portfolio";
import {
  exchangeRatesQuery,
  instrumentQuery,
  orderDepthQuery,
  positionsQuery,
  tradingRulesQuery,
} from "@/lib/avanza/queries";
import { formatInteger, formatPercent, formatPrice } from "@/lib/format";
import { m } from "@/lib/i18n";

/**
 * What a market order of `quantity` would cost against the live book, in SEK too for foreign
 * instruments, and the tick size at the best price. Suspends while loading.
 */
export function PreTradeEstimate({
  focus,
  side,
  quantity,
}: {
  focus: Focus;
  side: OrderSide;
  quantity: number;
}) {
  const { data: instrument } = useSuspenseQuery(instrumentQuery(focus.id, focus.type));
  const { data: depth } = useSuspenseQuery(orderDepthQuery(focus.id));
  const { data: positions } = useQuery(positionsQuery);
  // Decorations: without them the estimate still shows.
  const { data: rules } = useQuery(tradingRulesQuery(focus.id));
  const foreign = instrument.currency !== "SEK";
  const { data: rates } = useQuery({ ...exchangeRatesQuery, enabled: foreign });

  const fill = estimateFill(depth, side, quantity);
  // Avanza omits `levels` for some instruments, despite the SDK type.
  const best =
    side === OrderSide.Buy ? depth.levels?.[0]?.sellSide?.price : depth.levels?.[0]?.buySide?.price;
  const slippage = fill.averagePrice != null && best ? fill.averagePrice / best - 1 : null;
  const held = holding(positions, focus.id);
  const pnl =
    side === OrderSide.Sell && held && fill.averagePrice != null
      ? (fill.averagePrice - held.averagePrice) * Math.min(fill.filled, held.volume)
      : null;

  const rows: { label: string; value: string; className?: string }[] = [
    {
      label: m.instrument.preTrade.avgPrice,
      value: fill.averagePrice == null ? "–" : formatPrice(fill.averagePrice),
    },
    {
      label: m.instrument.preTrade.slippage,
      value:
        slippage == null
          ? "–"
          : m.instrument.preTrade.slippageValue(formatPercent(slippage), fill.levels),
    },
    {
      label: m.instrument.preTrade.total(instrument.currency),
      value: formatPrice(fill.cost),
      className: "font-medium",
    },
  ];
  // Avanza sends rates as Swedish decimal strings: you buy currency at `buyPrice`.
  const rate = rates?.find((r) => r.currency === instrument.currency);
  const sek =
    rate && Number((side === OrderSide.Buy ? rate.buyPrice : rate.sellPrice).replace(",", "."));
  if (foreign && sek)
    rows.push({ label: m.instrument.preTrade.total("SEK"), value: formatPrice(fill.cost * sek) });
  const tick = best != null && rules ? tickAt(rules.tickSizeList.tickSizeEntries, best) : undefined;
  if (tick != null) rows.push({ label: m.instrument.preTrade.tickSize, value: formatPrice(tick) });
  if (rules && rules.tradingUnit > 1)
    rows.push({
      label: m.instrument.preTrade.tradingUnit,
      value: formatInteger(rules.tradingUnit),
    });
  if (held)
    rows.unshift({
      label: m.instrument.chart.youOwn,
      value: formatInteger(held.volume),
      className: "sensitive",
    });
  if (fill.filled < quantity)
    rows.push({
      label: m.instrument.preTrade.visibleDepth,
      value: m.instrument.preTrade.only(formatInteger(fill.filled)),
      className: "text-down",
    });
  if (pnl != null)
    rows.push({
      label: m.instrument.preTrade.realized,
      value: formatPrice(pnl),
      className: cn("sensitive", pnl >= 0 ? "text-up" : "text-down"),
    });

  return (
    <dl className="flex flex-col gap-1">
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between">
          <dt className="text-muted-foreground">{r.label}</dt>
          <dd className={cn("num", r.className)}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
