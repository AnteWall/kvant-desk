import { AsyncBoundary } from "@/components/common/async-boundary";
import { Skeleton } from "@/components/common/skeleton";
import { InstrumentView } from "@/components/instrument/instrument-view";
import { useInstrumentRef } from "@/components/instrument/use-instrument";
import { m } from "@/lib/i18n";

const skeleton = (
  <div className="mx-auto flex max-w-6xl flex-col gap-6 px-10 py-10">
    <div className="flex items-center gap-3">
      <Skeleton className="size-11 rounded-lg" />
      <Skeleton className="h-5 w-48" />
    </div>
    <Skeleton className="h-12 w-56" />
    <Skeleton className="h-96 w-full opacity-60" />
  </div>
);

/**
 * One instrument as a calm page that scrolls, like Portfolio: who it is and its price, the
 * chart, what you own of it, then everything worth knowing. The order book and a pre-trade
 * estimate open beside it on demand (`T`), and stay open until closed.
 */
export function InstrumentPage() {
  const ref = useInstrumentRef();
  if (!ref) return null;
  return (
    <AsyncBoundary
      what={m.instrument.dossier.what.instrument}
      fallback={<div className="bg-card h-full rounded-md border">{skeleton}</div>}
      resetKey={ref.id}
    >
      <InstrumentView key={ref.id} instrumentRef={ref} />
    </AsyncBoundary>
  );
}
