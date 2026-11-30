import { useQuery } from "@tanstack/react-query";
import Big from "big.js";
import { useMemo } from "react";

import type { InstrumentId } from "@/lib/broker/model/instrument";
import type { Money } from "@/lib/broker/model/money";
import { sum } from "@/lib/broker/model/money";
import { brokerAccountsQuery, brokerPositionsQuery } from "@/lib/broker/queries";

/** Sum of `items`, or undefined when any is unknown. */
const total = (items: (Money | undefined)[], currency: string) =>
  items.every((m) => m) ? sum(items as Money[], currency) : undefined;

/**
 * What you hold of an instrument across every account and login, or undefined when you hold
 * none. Never suspends: the page shows without it.
 */
export function usePosition(id: InstrumentId) {
  const { data: positions } = useQuery(brokerPositionsQuery);
  const { data: accounts } = useQuery(brokerAccountsQuery);
  return useMemo(() => {
    const held = positions?.filter((p) => p.instrument === id && p.volume.gt(0)) ?? [];
    const currency = held[0]?.value.currency;
    if (!currency) return undefined;
    // ponytail: Avanza values every position in SEK; convert once a broker reports in others.
    const mine = held.filter((p) => p.value.currency === currency);
    const inCurrency = accounts?.filter((a) => a.value.currency === currency) ?? [];
    return {
      rows: mine.map((p) => ({
        position: p,
        account: accounts?.find((a) => a.id === p.accountId),
      })),
      volume: mine.reduce((v, p) => v.plus(p.volume), new Big(0)),
      value: sum(
        mine.map((p) => p.value),
        currency,
      ),
      cost: total(
        mine.map((p) => p.cost),
        currency,
      ),
      today: total(
        mine.map((p) => p.today),
        currency,
      ),
      portfolio: inCurrency.length
        ? sum(
            inCurrency.map((a) => a.value),
            currency,
          )
        : undefined,
    };
  }, [positions, accounts, id]);
}

export type HeldPosition = NonNullable<ReturnType<typeof usePosition>>;
