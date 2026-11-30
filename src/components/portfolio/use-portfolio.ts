import { useQueries, useSuspenseQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useSyncExternalStore } from "react";

import { useGroup } from "@/components/portfolio/holdings/use-groups";
import { getAccountId, subscribeAccount } from "@/lib/account";
import { lookThroughTypes, type LookThrough } from "@/lib/avanza/look-through";
import { lookThroughQuery } from "@/lib/avanza/queries";
import { avanzaType } from "@/lib/broker/avanza/map";
import type { Position } from "@/lib/broker/model/account";
import { InstrumentKind, type InstrumentId } from "@/lib/broker/model/instrument";
import { brokerNames } from "@/lib/broker/model/login";
import { brokerAccountsQuery, brokerPositionsQuery } from "@/lib/broker/queries";
import { formatCountry } from "@/lib/format";
import { inGroup } from "@/lib/groups";
import { m } from "@/lib/i18n";
import {
  applyFilters,
  baseCurrency,
  exposureShare,
  countryOf,
  toHoldings,
  type Classify,
  type Filter,
  type Holding,
} from "@/lib/portfolio";

/** Ways to split or narrow the holdings. */
export const dimensions = ["sector", "country", "kind", "currency", "account", "broker"] as const;
export type Dimension = (typeof dimensions)[number];
export type PortfolioFilter = Filter<Dimension>;

const unknown = { key: "~", label: m.portfolio.unclassified };

/** A holding's key in your groups (made before instrument ids): orderbook id, ISIN or name. */
export const groupKey = (h: Pick<Holding, "orderbookId" | "isin" | "name">) =>
  h.orderbookId ?? h.isin ?? h.name;

/**
 * Look-through of every stock, fund and ETF held, by instrument. One request per instrument,
 * cached for a day; a failed or unsupported one is simply missing.
 */
function useLookThroughs(holdings: readonly Holding[]) {
  const supported = holdings.flatMap((h) => {
    const type = avanzaType(h.kind);
    return h.orderbookId && type && lookThroughTypes.has(type)
      ? [{ key: h.key, query: lookThroughQuery(h.orderbookId, type) }]
      : [];
  });
  const results = useQueries({ queries: supported.map((s) => s.query) });
  const byKey = new Map<InstrumentId, LookThrough>();
  supported.forEach((s, i) => {
    const data = results[i]?.data;
    if (data) byKey.set(s.key, data);
  });
  return { byKey, pending: results.some((r) => r.isPending) };
}

/**
 * The portfolio in view: the picked scope (all, one account, one group) narrowed by `filters`,
 * merged into holdings. Suspends while positions and accounts load.
 */
const noFilters: PortfolioFilter[] = [];

export function usePortfolio(filters: readonly PortfolioFilter[] = noFilters) {
  const { data: positions } = useSuspenseQuery(brokerPositionsQuery);
  const { data: accounts } = useSuspenseQuery(brokerAccountsQuery);
  const stored = useSyncExternalStore(subscribeAccount, getAccountId);
  const group = useGroup();
  // Settings from before account ids hold the bare account number.
  const account = accounts.find((a) => a.id === stored || a.number === stored);

  const scoped = useMemo(
    () =>
      positions.filter((p) =>
        account
          ? p.accountId === account.id
          : !group || inGroup(group, p.listing?.brokerIds.avanza, p.isin, p.name),
      ),
    [positions, account, group],
  );
  const { byKey, pending } = useLookThroughs(useMemo(() => toHoldings(scoped), [scoped]));

  const classify = useCallback(
    (dimension: Dimension): Classify => {
      const byId = new Map(accounts.map((a) => [a.id, a]));
      switch (dimension) {
        case "sector":
          return (p: Position) => {
            const label =
              (p.kind === InstrumentKind.Stock && byKey.get(p.instrument)?.sectors[0]?.name) ||
              m.portfolio.kinds[p.kind];
            return { key: label, label };
          };
        case "country":
          return (p) => {
            const code = countryOf(p);
            return code ? { key: code, label: formatCountry(code) } : unknown;
          };
        case "kind":
          return (p) => ({ key: p.kind, label: m.portfolio.kinds[p.kind] });
        case "currency":
          return (p) => {
            const currency = p.listing?.currency ?? p.value.currency;
            return { key: currency, label: currency };
          };
        case "account":
          return (p) => ({ key: p.accountId, label: byId.get(p.accountId)?.name ?? p.accountId });
        case "broker":
          return (p) => {
            const broker = byId.get(p.accountId)?.broker;
            return broker ? { key: broker, label: brokerNames[broker] } : unknown;
          };
      }
    },
    [accounts, byKey],
  );

  // Sector and country look through funds and ETFs, like the allocation does: a global fund is
  // in the USA filter by its US part. Instruments without look-through data fall back to their
  // own sector or country.
  const share = useCallback(
    (f: PortfolioFilter, p: Position) => {
      const lookThrough = byKey.get(p.instrument);
      const parts =
        f.dimension === "country"
          ? lookThrough?.countries
          : f.dimension === "sector"
            ? lookThrough?.sectors
            : undefined;
      if (parts?.length) return exposureShare(parts, f.key);
      return classify(f.dimension)(p).key === f.key ? 1 : 0;
    },
    [byKey, classify],
  );
  const filtered = useMemo(() => applyFilters(scoped, filters, share), [scoped, filters, share]);
  const holdings = useMemo(() => toHoldings(filtered), [filtered]);

  // The accounts in view: the picked one, the ones an account filter names, else all.
  const accountFilter = filters.filter((f) => f.dimension === "account").map((f) => f.key);
  const inView = account
    ? [account]
    : accountFilter.length
      ? accounts.filter((a) => accountFilter.includes(a.id))
      : accounts;
  // Cash belongs to accounts, so it only counts when the view is whole accounts.
  const whole = !group && filters.every((f) => f.dimension === "account");
  const cash = whole
    ? inView.reduce(
        (s, a) => s + (a.cash.currency === baseCurrency ? a.cash.amount.toNumber() : 0),
        0,
      )
    : 0;

  return {
    positions: filtered,
    holdings,
    cash,
    accounts,
    /** The accounts in view, or undefined for all of them. */
    accountsInView: inView === accounts ? undefined : inView,
    /** Narrowed beyond whole accounts (a group, or a filter other than accounts). */
    narrowed: !whole,
    brokers: new Set(accounts.map((a) => a.broker)).size,
    lookThroughs: byKey,
    lookThroughsPending: pending,
    classify,
    /**
     * The part of a holding inside the filters (1 = all of it), for the ones that look through:
     * "63 % of this fund is in the USA".
     */
    exposure: (h: Holding) =>
      filters.reduce((x, f) => x * Math.min(share(f, h.positions[0]!), 1), 1),
  };
}
