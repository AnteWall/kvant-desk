import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useRouterState, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";

import { InstrumentType } from "@/lib/avanza/codes";
import { marketplaceQuery } from "@/lib/avanza/queries";
import { avanzaType, kindOf } from "@/lib/broker/avanza/map";
import type { InstrumentId, InstrumentInfo, InstrumentKind } from "@/lib/broker/model/instrument";
import { Broker } from "@/lib/broker/model/login";
import { brokerInstrumentQuery } from "@/lib/broker/queries";

/** Avanza's orderbook id and type code, for the parts of the page still on Avanza's own types. */
export type Focus = { id: string; type?: string };

export type InstrumentRef = { id: InstrumentId; kind?: InstrumentKind };

/** The instrument in view: `/instrument/$id`, or a pop-out's `?id=`. `?kind=` saves probing. */
export function useInstrumentRef(): InstrumentRef | undefined {
  const params = useParams({ strict: false }) as { id?: string };
  const search = useSearch({ strict: false }) as { id?: string; kind?: InstrumentKind };
  const id = params.id ?? search.id;
  return id ? { id: id as InstrumentId, kind: search.kind } : undefined;
}

/**
 * Opens an instrument's page; a pop-out switches its own instrument. Takes Avanza's orderbook id
 * and type code, as the pages not yet on the broker model have them.
 */
export function useOpenInstrument() {
  const navigate = useNavigate();
  const popout = useRouterState({ select: (s) => s.location.pathname === "/popout" });
  return useCallback(
    (orderbookId: string, type?: string) => {
      // The exact listing that was clicked.
      const id = `${Broker.Avanza}:${orderbookId}` as InstrumentId;
      const kind = type ? kindOf(type) : undefined;
      void (popout
        ? navigate({ to: "/popout", search: { id, kind } })
        : navigate({ to: "/instrument/$id", params: { id }, search: { kind } }));
    },
    [navigate, popout],
  );
}

/** Avanza's ids for an instrument it lists. */
export const avanzaFocus = (info: InstrumentInfo): Focus | undefined => {
  const id = info.listing.brokerIds.avanza;
  return id ? { id, type: avanzaType(info.kind) } : undefined;
};

/** The instrument in view, for chrome outside the page (status bar, assistant). Never fetches. */
export function useInstrumentInView() {
  const ref = useInstrumentRef();
  const { data: info } = useQuery({
    ...brokerInstrumentQuery(ref?.id ?? ("" as InstrumentId), ref?.kind),
    enabled: false,
  });
  return info && { info, focus: avanzaFocus(info) };
}

/** True while the instrument's market is open: gates every live poll. Funds never are. */
export function useMarketOpen(focus: Focus | undefined) {
  const enabled = !!focus && focus.type !== InstrumentType.Fund;
  const { data } = useQuery({ ...marketplaceQuery(focus?.id ?? ""), enabled, retry: false });
  return data?.marketOpen ?? false;
}
