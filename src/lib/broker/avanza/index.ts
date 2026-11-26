import type { AvanzaClient } from "@kvant-dev/avanza";

import type { Login } from "../model/login";
import type { BrokerProvider } from "../provider";
import { toAccount, toPositions } from "./map";

export function avanzaProvider(client: AvanzaClient, login: Login): BrokerProvider {
  return {
    login,
    accounts: async (signal) =>
      (await client.performance.totalValues(undefined, signal)).accounts.map((a) =>
        toAccount(a, login.id),
      ),
    positions: async (signal) =>
      toPositions(await client.positions.list(undefined, signal), login.id),
  };
}
