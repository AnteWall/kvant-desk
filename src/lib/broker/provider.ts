import type { Development, Period } from "./development";
import type { Account, Position } from "./model/account";
import type { Login } from "./model/login";

/**
 * One signed-in login. Each broker implements it in its own folder (`avanza/`), mapping its
 * API into the model once; nothing outside that folder sees the broker's own shapes.
 * Optional methods are features a broker may lack: callers check before using them.
 */
export interface BrokerProvider {
  readonly login: Login;
  accounts(signal?: AbortSignal): Promise<Account[]>;
  /** Positions on every account of the login. */
  positions(signal?: AbortSignal): Promise<Position[]>;
  /** Value and return over `period`, for some of the login's accounts or (undefined) all. */
  development?(
    period: Period,
    accounts: readonly Account[] | undefined,
    signal?: AbortSignal,
  ): Promise<Development>;
}
