import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { avanza, meQuery } from "@/lib/avanza/client";
import { refreshEvery } from "@/lib/refresh-intervals";

import { avanzaProvider } from "./avanza";
import { mergeDevelopments, type Period } from "./development";
import type { Account } from "./model/account";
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
  // Polls like the top bar's positions, so every view of the money moves together.
  refetchInterval: refreshEvery("positions"),
});

/** Positions on every account of every login. */
export const brokerPositionsQuery = queryOptions({
  queryKey: ["broker", "positions"],
  queryFn: ({ client, signal }) => fromAll(client, (p) => p.positions(signal)),
  refetchInterval: refreshEvery("positions"),
});

/**
 * Value and return over `period` for `accounts` (undefined: every account), merged over the
 * logins that can tell. Null when none can.
 */
export const brokerDevelopmentQuery = (period: Period, accounts?: readonly Account[]) =>
  queryOptions({
    queryKey: ["broker", "development", period, accounts?.map((a) => a.id) ?? "all"],
    queryFn: async ({ client, signal }) => {
      const parts = await Promise.all(
        providers(client).flatMap((p) => {
          const mine = accounts?.filter((a) => a.loginId === p.login.id);
          return p.development && (!mine || mine.length)
            ? [p.development(period, mine, signal)]
            : [];
        }),
      );
      return parts.length ? mergeDevelopments(parts) : null;
    },
    staleTime: 5 * 60_000,
  });
