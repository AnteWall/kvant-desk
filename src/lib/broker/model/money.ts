import Big from "big.js";

// Money is a decimal amount with its currency, never a bare float. Amounts in different
// currencies never add up silently: convert them first.

/** ISO 4217 code, upper case: `SEK`. */
export type Currency = string;

export type Money = { readonly amount: Big; readonly currency: Currency };

export const money = (amount: Big.BigSource, currency: Currency): Money => ({
  amount: new Big(amount),
  currency,
});

/** Total of amounts in `currency`. Throws on any other currency: that's a missing conversion. */
export function sum(items: readonly Money[], currency: Currency): Money {
  let total = new Big(0);
  for (const m of items) {
    if (m.currency !== currency) throw new Error(`Can't add ${m.currency} to ${currency}`);
    total = total.plus(m.amount);
  }
  return { amount: total, currency };
}
