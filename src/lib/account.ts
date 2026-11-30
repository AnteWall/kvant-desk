import { accountNumber } from "./broker/model/account";
import { getSetting, saveSetting } from "./settings";

// The account the views are scoped to; `null` = all accounts. Account-scoped queries read it in
// their queryFn (not their key), so changing it must reset them: see `useSetScope`.
// Stored as an `AccountId`; settings from before the broker model hold Avanza's bare account
// number, which `getAccount` reads the same way.
const KEY = "account";
const listeners = new Set<() => void>();

/** The picked account's id (or a pre-broker-model bare number), `null` = all accounts. */
export const getAccountId = () => getSetting<string | null>(KEY, null);

/** The picked account's number at its broker, for Avanza's account-scoped calls. */
// ponytail: assumes the picked account is Avanza's; skip non-Avanza accounts here once a
// second broker can be picked.
export const getAccount = () => {
  const id = getAccountId();
  return id ? accountNumber(id) : null;
};

/** As `accountIds`-style filters want it: omitted means all accounts. */
export const accountIds = () => {
  const id = getAccount();
  return id ? [id] : undefined;
};

export function setAccount(id: string | null) {
  void saveSetting(KEY, id);
  for (const l of listeners) l();
}

export function subscribeAccount(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** First query-key segments whose data depends on the selected account. */
export const accountScopedKeys = new Set(["positions", "portfolio", "transactions", "orders"]);
