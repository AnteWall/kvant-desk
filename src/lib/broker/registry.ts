import type { InstrumentId, InstrumentRef } from "./model/instrument";
import type { Broker } from "./model/login";

// Broker id → ISIN-based id, learned whenever a broker sends both. A later ref carrying only
// that broker id (a transaction without an ISIN, say) then resolves to the same instrument.
// ponytail: in memory only, refilled by each positions load; persist it in settings once a
// broker sends ids without ISINs before anything has linked them.
const aliases = new Map<string, InstrumentId>();

/**
 * The instrument a ref points at: `isin:<ISIN>` when the ISIN is known (directly or through a
 * broker id seen with one), else the broker's own id, which stays local to that broker.
 */
export function instrumentId(ref: InstrumentRef): InstrumentId {
  const keys = Object.entries(ref.brokerIds).map(([broker, id]) => `${broker}:${id}`);
  if (ref.isin) {
    const id = `isin:${ref.isin}` as InstrumentId;
    for (const k of keys) aliases.set(k, id);
    return id;
  }
  for (const k of keys) {
    const known = aliases.get(k);
    if (known) return known;
  }
  if (!keys[0]) throw new Error("An instrument needs an ISIN or a broker id");
  return keys[0] as InstrumentId;
}

/** `broker`'s own id in a broker-local id (`avanza:5247`). */
export function brokerIdOf(id: InstrumentId, broker: Broker): string | undefined {
  const prefix = `${broker}:`;
  return id.startsWith(prefix) ? id.slice(prefix.length) : undefined;
}
