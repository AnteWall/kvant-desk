import type { Development, Period } from "./development";
import type { Account, Position } from "./model/account";
import type { InstrumentId, InstrumentInfo, InstrumentKind } from "./model/instrument";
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
  /**
   * The instrument as this broker lists it, or null when it doesn't know it. `kind` is a hint
   * that saves probing.
   */
  instrument?(
    id: InstrumentId,
    kind?: InstrumentKind,
    signal?: AbortSignal,
  ): Promise<InstrumentInfo | null>;
  /** Value and return over `period`, for some of the login's accounts or (undefined) all. */
  development?(
    period: Period,
    accounts: readonly Account[] | undefined,
    signal?: AbortSignal,
  ): Promise<Development>;
}
