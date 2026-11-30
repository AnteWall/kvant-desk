import Big from "big.js";

import type { Position } from "./broker/model/account";
import type { InstrumentId, InstrumentKind, ISIN } from "./broker/model/instrument";
import { sum, type Money } from "./broker/model/money";

// The portfolio page's view of positions: merged per instrument, split into sections, narrowed
// by filters. Sums run in decimals; the results are plain numbers in the base currency, ready
// for tables and charts.

// ponytail: every account Avanza reports is in SEK; convert through FX rates when a broker
// reports accounts in other currencies (`sum` throws until then rather than mixing them).
export const baseCurrency = "SEK";

/** One instrument across every account that holds it. Money in the base currency. */
export type Holding = {
  key: InstrumentId;
  name: string;
  kind: InstrumentKind;
  isin?: ISIN;
  /** Where it's listed, else where the issuer is (from the ISIN): ISO 3166 alpha-2. */
  country?: string;
  /** Trading currency. */
  currency: string;
  /** Avanza's quote id, for market data (sectors, logos, look-through, the instrument page). */
  orderbookId?: string;
  positions: Position[];
  value: number;
  /** Change since the last close. */
  today: number;
  /** Cost and gain over the positions with a known cost. */
  cost: number;
  gain: number;
};

const add = (items: (Money | undefined)[]) =>
  sum(
    items.filter((m): m is Money => m != null),
    baseCurrency,
  ).amount;

/** A position's country: its market's, else its issuer's from the ISIN. */
export const countryOf = (p: Position) => p.listing?.country ?? p.isin?.slice(0, 2);

/** Positions merged per instrument, largest first. */
export function toHoldings(positions: readonly Position[]): Holding[] {
  const byInstrument = Map.groupBy(positions, (p) => p.instrument);
  return [...byInstrument.values()]
    .map((ps) => {
      const first = ps[0]!;
      const costed = ps.filter((p) => p.cost);
      const cost = add(costed.map((p) => p.cost));
      const listed = ps.find((p) => p.listing);
      return {
        key: first.instrument,
        name: first.name,
        kind: first.kind,
        isin: first.isin,
        country: countryOf(listed ?? first),
        currency: listed?.listing?.currency ?? first.value.currency,
        orderbookId: listed?.listing?.brokerIds.avanza,
        positions: ps,
        value: add(ps.map((p) => p.value)).toNumber(),
        today: add(ps.map((p) => p.today)).toNumber(),
        cost: cost.toNumber(),
        gain: add(costed.map((p) => p.value))
          .minus(cost)
          .toNumber(),
      };
    })
    .sort((a, b) => b.value - a.value);
}

/** Today's change as a ratio of yesterday's value. */
export const todayRatio = (x: { value: number; today: number }) =>
  x.value - x.today > 0 ? x.today / (x.value - x.today) : 0;

/** Where a position falls on one dimension (its sector, its account…). */
export type Bucket = { key: string; label: string };
export type Classify = (p: Position) => Bucket;

export type Section = Bucket & {
  holdings: Holding[];
  value: number;
  today: number;
  cost: number;
  gain: number;
};

/**
 * Positions split by `classify`, each part merged into holdings, largest part first. Splitting
 * positions rather than holdings lets a dimension like the account divide one instrument.
 */
export function sections(positions: readonly Position[], classify: Classify): Section[] {
  return [...Map.groupBy(positions, (p) => classify(p).key).values()]
    .map((ps) => {
      const holdings = toHoldings(ps);
      return { ...classify(ps[0]!), holdings, ...totals(holdings) };
    })
    .sort((a, b) => b.value - a.value);
}

/** Value, today's change, cost and gain added up over `holdings`, in decimals. */
export function totals(holdings: readonly Holding[]) {
  const total = (k: "value" | "today" | "cost" | "gain") =>
    holdings.reduce((s, h) => s.plus(h[k]), new Big(0)).toNumber();
  return { value: total("value"), today: total("today"), cost: total("cost"), gain: total("gain") };
}

/** A narrowing to one bucket of one dimension. */
export type Filter<D extends string = string> = Bucket & { dimension: D };

/** How much of a position (0 to 1) is inside a filter: all or nothing, or part of a fund. */
export type FilterShare<D extends string> = (filter: Filter<D>, p: Position) => number;

/** The positions with any part inside every filter. */
export const applyFilters = <D extends string>(
  positions: readonly Position[],
  filters: readonly Filter<D>[],
  share: FilterShare<D>,
) => positions.filter((p) => filters.every((f) => share(f, p) > 0));

/**
 * The share of an instrument in one bucket of its look-through (a fund's weight in a country),
 * matched by key or, for exposures without one, name.
 */
export const exposureShare = (
  exposures: readonly { key?: string; name: string; weight: number }[],
  key: string,
) => exposures.reduce((s, e) => ((e.key ?? e.name) === key ? s + e.weight : s), 0);

type SortKey = string | number | null | undefined;

/**
 * `rows` ordered by `key`: numbers by size, text alphabetically (Swedish order), and blanks
 * (null, undefined, "") last whichever way the sort runs. Stable for ties.
 */
export function sortBy<T>(rows: readonly T[], key: (row: T) => SortKey, desc: boolean): T[] {
  const blank = (v: SortKey) => v == null || v === "";
  return [...rows].sort((a, b) => {
    const x = key(a);
    const y = key(b);
    if (blank(x) || blank(y)) return +blank(x) - +blank(y);
    const order =
      typeof x === "number" && typeof y === "number"
        ? x - y
        : String(x).localeCompare(String(y), "sv");
    return desc ? -order : order;
  });
}
