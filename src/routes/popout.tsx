import { createFileRoute } from "@tanstack/react-router";

import { InstrumentPage } from "@/components/instrument/instrument-page";
import { parseKind, type InstrumentKind } from "@/lib/broker/model/instrument";

// A pinned instrument in its own window, opened with `openPopout`.
export const Route = createFileRoute("/popout")({
  validateSearch: (search): { id?: string; kind?: InstrumentKind } => ({
    id: typeof search.id === "string" ? search.id : undefined,
    kind: parseKind(search.kind),
  }),
  component: InstrumentPage,
});
