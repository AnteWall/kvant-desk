import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { avanza, meQuery } from "@/lib/avanza/client";

import { avanzaProvider } from "./avanza";
import { Broker, loginId } from "./model/login";
import type { BrokerProvider } from "./provider";

// Normalized reads, merged over every login. Pages move here from `@/lib/avanza/queries` one
// at a time as they're overhauled.

// ponytail: the signed-in Avanza user is the only login; a logins store replaces this when a
// second broker arrives.
function providers(client: QueryClient): BrokerProvider[] {
  const user = client.getQueryData(meQuery.queryKey);
  if (!user) return [];
  const login = {
    id: loginId(Broker.Avanza, user.id),
    broker: Broker.Avanza,
    name: user.greetingName,
  };
  return [avanzaProvider(avanza, login)];
}

// ponytail: one failing login fails the query; mark that login stale instead once there are two.
const fromAll = async <T>(client: QueryClient, load: (p: BrokerProvider) => Promise<T[]>) =>
  (await Promise.all(providers(client).map(load))).flat();

export const brokerAccountsQuery = queryOptions({
  queryKey: ["broker", "accounts"],
  queryFn: ({ client, signal }) => fromAll(client, (p) => p.accounts(signal)),
  staleTime: 5 * 60_000,
});

/** Positions on every account of every login. */
export const brokerPositionsQuery = queryOptions({
  queryKey: ["broker", "positions"],
  queryFn: ({ client, signal }) => fromAll(client, (p) => p.positions(signal)),
  staleTime: 5 * 60_000,
});
