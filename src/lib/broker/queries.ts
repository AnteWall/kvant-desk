import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { avanza, meQuery } from "@/lib/avanza/client";
import { quoteQuery } from "@/lib/avanza/queries";
import { refreshEvery } from "@/lib/refresh-intervals";

import { avanzaProvider } from "./avanza";
import { toQuote } from "./avanza/map";
import { mergeDevelopments, type Period } from "./development";
import type { Account } from "./model/account";
import type { InstrumentId, InstrumentKind, Listing } from "./model/instrument";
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
  return [avanzaProvider(avanza, login, client)];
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

/**
 * An instrument from the first login whose broker knows it. `kind` is a hint that saves
 * probing; it isn't part of the key, so a link with and without it share the cache.
 */
export const brokerInstrumentQuery = (id: InstrumentId, kind?: InstrumentKind) =>
  queryOptions({
    queryKey: ["broker", "instrument", id],
    queryFn: async ({ client, signal }) => {
      for (const p of providers(client)) {
        const info = await p.instrument?.(id, kind, signal);
        if (info) return info;
      }
      throw new Error(`No broker lists ${id}`);
    },
    staleTime: 60 * 60_000,
  });

/**
 * A listing's live quote.
 * ponytail: Avanza serves every listing's quote, on its own cache key so its push stream keeps
 * moving it; route by `listing.brokerIds` once a second broker has listings of its own.
 */
export const brokerQuoteQuery = (listing: Listing) =>
  queryOptions({ ...quoteQuery(listing.brokerIds.avanza ?? ""), select: toQuote });
