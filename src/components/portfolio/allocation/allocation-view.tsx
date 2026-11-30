import { useQuery } from "@tanstack/react-query";

import { TableSkeleton } from "@/components/common/table-skeleton";
import { AllocationTable } from "@/components/portfolio/allocation/allocation-table";
import {
  usePortfolio,
  type Dimension,
  type PortfolioFilter,
} from "@/components/portfolio/use-portfolio";
import { fractions, lookThrough, slices, unclassified, type Slice } from "@/lib/avanza/portfolio";
import { fundAnalysisQuery } from "@/lib/avanza/queries";
import { InstrumentKind } from "@/lib/broker/model/instrument";
import { m } from "@/lib/i18n";
import { baseCurrency } from "@/lib/portfolio";

export const allocationViews = [
  "instrument",
  "sector",
  "country",
  "type",
  "currency",
  "underlying",
] as const;
export type AllocationViewKind = (typeof allocationViews)[number];
// Views whose slices are a filter dimension: clicking one narrows the holdings to it.
const filterBy: Partial<Record<AllocationViewKind, Dimension>> = {
  sector: "sector",
  country: "country",
  type: "kind",
  currency: "currency",
};
const cashKey = "~cash";

/** Where the money is, sliced one way (funds looked through). Clicking a slice calls `onFilter`. */
export function AllocationView({
  view,
  filters,
  onFilter,
}: {
  view: AllocationViewKind;
  filters: readonly PortfolioFilter[];
  onFilter: (filter: PortfolioFilter) => void;
}) {
  const { holdings, cash, lookThroughs, lookThroughsPending } = usePortfolio(filters);
  // Decoration: without it funds count as unclassified rather than failing the view.
  const funds = useQuery({ ...fundAnalysisQuery, enabled: view === "currency" });
  const withCash = (entries: { key?: string; name: string; code?: string; value: number }[]) =>
    cash > 0 ? [...entries, { key: cashKey, name: m.common.cash, value: cash }] : entries;
  const dimension = filterBy[view];
  const onSlice =
    dimension &&
    ((s: Slice) =>
      s.key !== unclassified &&
      s.key !== cashKey &&
      onFilter({ dimension, key: s.key, label: s.name }));

  if (["sector", "country", "underlying"].includes(view) && lookThroughsPending)
    return <TableSkeleton rows={8} columns={3} />;
  switch (view) {
    case "instrument":
      return (
        <AllocationTable
          slices={slices(
            withCash(
              holdings.map((h) => ({ key: h.key, name: h.name, code: h.country, value: h.value })),
            ),
          )}
          limit={12}
        />
      );
    case "sector":
      // shortcut: names are shown as each source sends them (Avanza stock sectors vs fund
      // reports), so one industry can appear twice; add a mapping table if that gets noisy.
      return (
        <AllocationTable
          slices={lookThrough(holdings, (h) => lookThroughs.get(h.key)?.sectors)}
          rest={unclassified}
          restNote={m.portfolio.allocation.sectorNote}
          onSlice={onSlice}
        />
      );
    case "country":
      return (
        <AllocationTable
          slices={lookThrough(holdings, (h) => lookThroughs.get(h.key)?.countries)}
          rest={unclassified}
          restNote={m.portfolio.allocation.countryNote}
          onSlice={onSlice}
        />
      );
    case "type":
      return (
        <AllocationTable
          slices={slices(
            withCash(
              holdings.map((h) => ({
                key: h.kind,
                name: m.portfolio.kinds[h.kind],
                value: h.value,
              })),
            ),
          )}
          onSlice={onSlice}
        />
      );
    case "currency": {
      if (funds.isPending) return <TableSkeleton rows={4} columns={3} />;
      // Fund guides have no currency split, so funds share Avanza's analysis of all your funds.
      const fundCurrencies = fractions(
        funds.data?.currencyChartData.map((e) => ({ name: e.name, key: e.name, weight: e.y })) ??
          [],
      );
      // shortcut: cash counts as the base currency (brokers report it converted).
      const parts = [
        ...holdings.map((h) =>
          h.kind === InstrumentKind.Fund
            ? { value: h.value, parts: fundCurrencies }
            : { value: h.value, parts: [{ name: h.currency, key: h.currency, weight: 1 }] },
        ),
        { value: cash, parts: [{ name: baseCurrency, key: baseCurrency, weight: 1 }] },
      ];
      return (
        <AllocationTable
          slices={lookThrough(parts, (p) => p.parts)}
          rest={unclassified}
          onSlice={onSlice}
        />
      );
    }
    case "underlying": {
      const rest = m.portfolio.allocation.undisclosed;
      return (
        <AllocationTable
          slices={lookThrough(
            holdings,
            // Instruments we can't look into count as their own holding.
            (h) =>
              lookThroughs.get(h.key)?.holdings ?? [
                { name: h.name, key: h.orderbookId ?? h.key, weight: 1 },
              ],
            rest,
          )}
          rest={rest}
          restNote={m.portfolio.allocation.underlyingNote}
          limit={40}
        />
      );
    }
  }
}
