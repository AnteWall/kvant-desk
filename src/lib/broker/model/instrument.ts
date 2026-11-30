import type { Broker } from "./login";
import type { Currency } from "./money";

// Two ideas, kept apart:
// - The instrument is what you own. Its ISIN names it whatever market or currency you see it
//   through, so holdings of one ISIN merge across accounts and brokers.
// - A listing is where it trades (marketplace, currency, the broker's quote id). Only quotes,
//   charts and orders need one.
// Brokers send different subsets of ids; `registry.ts` turns whatever they send into one
// `InstrumentId`.

/** A checked ISIN (format and check digit). Build one with `parseISIN`. */
export type ISIN = string & { readonly __brand: "ISIN" };

/** ISO 10383 market identifier: `XSTO`. */
export type MIC = string;

/** Opaque key for an instrument. Views compare it, they never parse it. */
export type InstrumentId = string & { readonly __brand: "InstrumentId" };

/** Each broker's own id for the same thing. */
export type BrokerIds = Partial<Record<Broker, string>>;

/** What a broker tells us about an instrument's identity. */
export type InstrumentRef = { isin?: ISIN; brokerIds: BrokerIds };

export type Listing = {
  /** Missing when the broker doesn't say, or the instrument isn't listed (funds at NAV). */
  mic?: MIC;
  /** The market's country (ISO 3166 alpha-2), when the broker gives that rather than a MIC. */
  country?: string;
  currency: Currency;
  /** The marketplace's name as the broker shows it: `Stockholmsbörsen`. */
  marketName?: string;
  brokerIds: BrokerIds;
};

export const InstrumentKind = {
  Stock: "stock",
  Fund: "fund",
  ETF: "etf",
  Certificate: "certificate",
  Warrant: "warrant",
  Option: "option",
  Future: "future",
  Bond: "bond",
  Index: "index",
  Other: "other",
} as const;
export type InstrumentKind = (typeof InstrumentKind)[keyof typeof InstrumentKind];

/** Periods a return is shown over, ending today. */
export const ReturnPeriod = {
  OneWeek: "1w",
  OneMonth: "1m",
  ThreeMonths: "3m",
  ThisYear: "ytd",
  OneYear: "1y",
  ThreeYears: "3y",
  FiveYears: "5y",
  TenYears: "10y",
} as const;
export type ReturnPeriod = (typeof ReturnPeriod)[keyof typeof ReturnPeriod];

/** An instrument as one broker describes it, through the listing it serves. */
export type InstrumentInfo = {
  id: InstrumentId;
  isin?: ISIN;
  name: string;
  /** Ticker-like name: `SAAB B`. The name again when the broker has none. */
  shortName: string;
  kind: InstrumentKind;
  /** Where its quotes, chart and orders come from. */
  listing: Listing;
  /** Closing price at the start of each period, for returns up to the live price. */
  closes: Partial<Record<ReturnPeriod, number>>;
  /** The last price the details carry, for instruments without a live quote (a fund's NAV). */
  price?: { value: number; changeRatio?: number; date: string };
};

/** A listing's price right now. Prices are in the listing's currency. */
export type Quote = {
  last?: number;
  /** Since the previous close, as a ratio (0.03 = +3 %). */
  changeRatio?: number;
  high?: number;
  low?: number;
  /** Volume-weighted average price today. */
  vwap?: number;
  volume?: number;
  /** Value traded today, in the listing's currency. */
  turnover?: number;
  realTime: boolean;
};

/** Return from each period's close up to `last`, in `periods` order, skipping unknown ones. */
export const periodReturns = (
  last: number,
  closes: InstrumentInfo["closes"],
  periods: readonly ReturnPeriod[] = Object.values(ReturnPeriod),
) =>
  periods.flatMap((period) => {
    const then = closes[period];
    return then && then > 0 ? [{ period, ratio: last / then - 1 }] : [];
  });

/** The ISIN in `raw`, or undefined when it's malformed or fails its check digit. */
export function parseISIN(raw: string | null | undefined): ISIN | undefined {
  const s = raw?.trim().toUpperCase();
  if (!s || !/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(s)) return undefined;
  // Letters become two digits (A = 10 … Z = 35), then a Luhn check over the digit string.
  const digits = [...s].map((c) => parseInt(c, 36)).join("");
  let total = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    total += d;
  }
  return total % 10 === 0 ? (s as ISIN) : undefined;
}

/** `raw` when it names a kind (a URL's `?kind=`), else undefined. */
export const parseKind = (raw: unknown) =>
  (Object.values(InstrumentKind) as unknown[]).includes(raw) ? (raw as InstrumentKind) : undefined;
