import { createFileRoute } from "@tanstack/react-router";

import { InstrumentPage } from "@/components/instrument/instrument-page";
import { parseKind, type InstrumentKind } from "@/lib/broker/model/instrument";

// `$id` is an InstrumentId (`avanza:5247`, `isin:SE0000112385`). `kind` is a hint that saves
// the broker probing for the instrument's type.
export const Route = createFileRoute("/instrument/$id")({
  validateSearch: (search): { kind?: InstrumentKind } => ({ kind: parseKind(search.kind) }),
  component: InstrumentPage,
});
