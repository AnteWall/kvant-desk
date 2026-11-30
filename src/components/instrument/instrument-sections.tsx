import type { ReactNode } from "react";

import { AsyncBoundary } from "@/components/common/async-boundary";
import { Skeleton } from "@/components/common/skeleton";
import { About } from "@/components/instrument/dossier/about";
import { Analysts } from "@/components/instrument/dossier/analysts";
import { Dividends } from "@/components/instrument/dossier/dividends";
import { EtfAbout } from "@/components/instrument/dossier/etf-about";
import { FinancialsChart } from "@/components/instrument/dossier/financials-chart";
import { Insiders } from "@/components/instrument/dossier/insiders";
import { KeyRatios } from "@/components/instrument/dossier/key-ratios";
import { LatestReport } from "@/components/instrument/dossier/latest-report";
import { Owners } from "@/components/instrument/dossier/owners";
import { Section, SectionRow } from "@/components/instrument/dossier/section";
import { Signals } from "@/components/instrument/dossier/signals";
import { Snapshot } from "@/components/instrument/dossier/snapshot";
import { FundDetails } from "@/components/instrument/fundamentals/fund-details";
import { InstrumentNews } from "@/components/instrument/news/instrument-news";
import { InstrumentNotes } from "@/components/instrument/notes/instrument-notes";
import type { HeldPosition } from "@/components/instrument/use-position";
import { YourPosition } from "@/components/instrument/your-position";
import { InstrumentType } from "@/lib/avanza/codes";
import type { Instrument } from "@/lib/avanza/instrument";
import { m } from "@/lib/i18n";

const names = m.instrument.dossier.what;

const skeleton = (
  <div className="flex flex-col gap-3">
    <Skeleton className="h-4 w-32" />
    <Skeleton className="h-16 w-full opacity-60" />
  </div>
);

/**
 * Everything below the chart, most decisive first: your position next to the stock at a glance,
 * then the company, its numbers and owners, or a fund's details; news and your notes last.
 * Each part loads and fails on its own.
 */
export function InstrumentSections({
  instrument,
  position,
}: {
  instrument: Instrument;
  position: HeldPosition | undefined;
}) {
  const id = instrument.orderbookId;
  const part = (what: string, node: ReactNode) => (
    <AsyncBoundary what={what} fallback={skeleton} compact resetKey={id}>
      {node}
    </AsyncBoundary>
  );
  const fund = instrument.kind === "fund";
  const etf = instrument.type === InstrumentType.Etf;

  return (
    <>
      {(position || instrument.stock) && (
        <div className="grid gap-x-12 gap-y-16 @4xl:grid-cols-3">
          {position && <YourPosition position={position} />}
          {instrument.stock && (
            <div className="min-w-0 @4xl:col-span-2 @4xl:first:col-span-3">
              {part(names.snapshot, <Snapshot instrument={instrument} />)}
            </div>
          )}
        </div>
      )}

      {instrument.stock && (
        <>
          <div className="empty:hidden">
            {part(names.signals, <Signals instrument={instrument} />)}
          </div>
          <SectionRow>
            {part(names.profile, <About instrument={instrument} />)}
            {part(names.report, <LatestReport orderbookId={id} />)}
          </SectionRow>
          <SectionRow>
            {part(names.ratios, <KeyRatios instrument={instrument} />)}
            {part(names.financials, <FinancialsChart orderbookId={id} />)}
          </SectionRow>
          <SectionRow>
            <div className="flex flex-col gap-16">
              {part(names.analysts, <Analysts orderbookId={id} />)}
              {part(names.dividends, <Dividends orderbookId={id} />)}
            </div>
            {part(names.owners, <Owners orderbookId={id} />)}
          </SectionRow>
          {part(names.insiders, <Insiders orderbookId={id} />)}
        </>
      )}
      {fund && (
        <Section title={m.common.fund}>
          {part(names.fund, <FundDetails orderbookId={id} />)}
        </Section>
      )}
      {etf && part(names.etf, <EtfAbout orderbookId={id} />)}

      <SectionRow>
        <Section title={m.instrument.dossier.news}>
          {part(names.news, <InstrumentNews orderbookId={id} />)}
        </Section>
        <Section title={m.instrument.dossier.notes}>
          {part(names.notes, <InstrumentNotes orderbookId={id} />)}
        </Section>
      </SectionRow>
    </>
  );
}
