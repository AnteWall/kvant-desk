import { useSuspenseQuery } from "@tanstack/react-query";
import { openUrl } from "@tauri-apps/plugin-opener";
import { ArrowUpRight } from "lucide-react";

import { StatList } from "@/components/instrument/chart/stat-list";
import { Section } from "@/components/instrument/dossier/section";
import { Button } from "@/components/ui/button";
import type { Instrument } from "@/lib/avanza/instrument";
import { stockDetailsQuery } from "@/lib/avanza/queries";
import { formatCompact } from "@/lib/format";
import { m } from "@/lib/i18n";

/** What the company does, who runs it and how big it is. */
export function About({ instrument }: { instrument: Instrument }) {
  const { data } = useSuspenseQuery(stockDetailsQuery(instrument.orderbookId));
  const company = data.company;
  const cap = instrument.stock?.keyIndicators.marketCapital;

  const stats = [
    instrument.sector && { label: m.instrument.about.sector, value: instrument.sector, text: true },
    cap && {
      label: m.instrument.about.marketCap,
      value: `${formatCompact(cap.value)} ${cap.currency}`,
    },
    company?.totalNumberOfShares && {
      label: m.instrument.about.shares,
      value: formatCompact(company.totalNumberOfShares),
    },
    company?.ceo && { label: m.instrument.about.ceo, value: company.ceo, text: true },
    company?.chairman && {
      label: m.instrument.about.chairman,
      value: company.chairman,
      text: true,
    },
  ].filter((s) => !!s);

  if (!company?.description && stats.length === 0) return null;
  return (
    <Section
      title={m.instrument.about.title}
      aside={
        company?.homepage && (
          <Button
            variant="ghost"
            size="xs"
            className="text-muted-foreground"
            onClick={() => void openUrl(company.homepage!)}
          >
            {m.instrument.about.investorSite} <ArrowUpRight />
          </Button>
        )
      }
    >
      <div className="flex flex-col gap-3">
        {company?.description && (
          <p className="max-w-prose leading-relaxed">{company.description}</p>
        )}
        <StatList stats={stats} />
      </div>
    </Section>
  );
}
