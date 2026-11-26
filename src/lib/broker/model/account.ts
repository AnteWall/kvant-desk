import type Big from "big.js";

import type { InstrumentId, InstrumentKind, ISIN, Listing } from "./instrument";
import type { LoginId } from "./login";
import type { Money } from "./money";

/** `<login>/<account number>`: a broker's account number is only unique within its login. */
export type AccountId = string & { readonly __brand: "AccountId" };

export const accountId = (login: LoginId, number: string) => `${login}/${number}` as AccountId;

/** The tax wrapper, which decides tax and analytics. */
export const AccountKind = {
  Isk: "isk",
  Kf: "kf",
  Af: "af",
  Tjp: "tjp",
  Pension: "pension",
  Savings: "savings",
  Other: "other",
} as const;
export type AccountKind = (typeof AccountKind)[keyof typeof AccountKind];

/** Balances are in the account's own currency. */
export type Account = {
  id: AccountId;
  loginId: LoginId;
  /** The broker's own account number, for its API and links to its site. */
  number: string;
  name: string;
  kind: AccountKind;
  /** Holdings plus cash. */
  value: Money;
  cash: Money;
  /** What can be spent, credit included. Missing when the broker doesn't say. */
  buyingPower?: Money;
};

/** One instrument in one account. */
export type Position = {
  accountId: AccountId;
  instrument: InstrumentId;
  isin?: ISIN;
  name: string;
  kind: InstrumentKind;
  /** Where it trades, for quotes and charts. Missing when the broker has no market for it. */
  listing?: Listing;
  volume: Big;
  /** Market value, in the account's currency. */
  value: Money;
  /** What it cost, in the account's currency. Missing when unknown (transferred in). */
  cost?: Money;
  /** Change in value since the last close, in the account's currency. */
  today?: Money;
  /** Average price paid, in the instrument's currency. */
  averagePrice?: Money;
  /** In the instrument's currency, so live quotes can revalue the position. */
  lastPrice?: Money;
};
