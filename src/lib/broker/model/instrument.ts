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
