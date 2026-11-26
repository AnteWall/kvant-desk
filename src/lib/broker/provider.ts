import type { Account, Position } from "./model/account";
import type { Login } from "./model/login";

/**
 * One signed-in login. Each broker implements it in its own folder (`avanza/`), mapping its
 * API into the model once; nothing outside that folder sees the broker's own shapes.
 */
export interface BrokerProvider {
  readonly login: Login;
  accounts(signal?: AbortSignal): Promise<Account[]>;
  /** Positions on every account of the login. */
  positions(signal?: AbortSignal): Promise<Position[]>;
}
