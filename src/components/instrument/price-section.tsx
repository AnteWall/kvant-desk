import type { ChartPeriod } from "@kvant-dev/avanza";
import { useEffect, useState, useTransition } from "react";

import { AsyncBoundary } from "@/components/common/async-boundary";
import { Segmented } from "@/components/common/segmented";
import { Skeleton } from "@/components/common/skeleton";
import { FundChart } from "@/components/instrument/chart/fund-chart";
import { ListedChart } from "@/components/instrument/chart/listed-chart";
import type { Instrument } from "@/lib/avanza/instrument";
import { InstrumentKind, type InstrumentInfo } from "@/lib/broker/model/instrument";
import { m } from "@/lib/i18n";
import { isTyping } from "@/lib/keys";

const p = m.instrument.periods;
const ranges: { label: string; value: ChartPeriod }[] = [
  { label: p.d1, value: "today" },
  { label: p.w1, value: "one_week" },
  { label: p.m1, value: "one_month" },
  { label: p.ytd, value: "this_year" },
  { label: p.y1, value: "one_year" },
  { label: p.y5, value: "five_years" },
];
const fundRanges = ranges.filter((r) => r.value !== "today");

/**
 * The price chart with its range. Funds are priced once a day,
 * so they have no 1D range. `1…6` picks a range, counting the buttons shown.
 */
export function PriceSection({
  info,
  instrument,
}: {
  info: InstrumentInfo;
  instrument: Instrument;
}) {
  const fund = info.kind === InstrumentKind.Fund;
  const shown = fund ? fundRanges : ranges;
  const [period, setPeriodNow] = useState<ChartPeriod>(shown[0]!.value);
  // A transition keeps the current chart up while the next range loads.
  const [, startTransition] = useTransition();
  const setPeriod = (next: ChartPeriod) => startTransition(() => setPeriodNow(next));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || isTyping(e)) return;
      const range = shown[Number(e.key) - 1];
      if (range) startTransition(() => setPeriodNow(range.value));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shown]);

  const picker = (
    <Segmented
      label={m.instrument.dossier.range}
      numeric
      options={shown.map((r, i) => ({ ...r, title: `${r.label} (${i + 1})` }))}
      value={period}
      onChange={setPeriod}
    />
  );

  return (
    <section className="flex flex-col gap-4">
      {fund && <div className="flex">{picker}</div>}
      <div className="h-96">
        <AsyncBoundary
          what={m.instrument.chart.whatChart}
          fallback={<Skeleton className="h-full w-full rounded-md opacity-60" />}
          resetKey={info.id}
        >
          {fund ? (
            <FundChart instrument={instrument} period={period} />
          ) : (
            <ListedChart instrument={instrument} period={period} leading={picker} />
          )}
        </AsyncBoundary>
      </div>
    </section>
  );
}
