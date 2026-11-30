import { useQuery } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import { useMemo } from "react";

import { Section } from "@/components/instrument/dossier/section";
import { SignalTone } from "@/components/signals/signal-tone";
import { useSignals } from "@/components/signals/use-signals";
import { Button } from "@/components/ui/button";
import { InstrumentType } from "@/lib/avanza/codes";
import type { Instrument } from "@/lib/avanza/instrument";
import { universeQuery } from "@/lib/avanza/queries";
import { formatDay } from "@/lib/format";
import { m } from "@/lib/i18n";
import { openRuleDialog } from "@/lib/rule-dialog";

/**
 * The stock's recent signals (the Signals page's feed, for this one stock) with a shortcut to
 * be alerted on new ones. Renders nothing while there are none.
 */
export function Signals({ instrument }: { instrument: Instrument }) {
  const id = instrument.orderbookId;
  const { data: universe } = useQuery(universeQuery);
  const known = universe?.find((s) => s.orderbookId === id);
  const stocks = useMemo(
    () => [
      known ?? {
        orderbookId: id,
        name: instrument.name,
        currency: "",
        held: false,
        watched: false,
        value: 0,
      },
    ],
    [known, id, instrument.name],
  );
  const { signals } = useSignals(stocks);
  if (signals.length === 0) return null;
  return (
    <Section
      title={m.instrument.signals.title}
      aside={
        <Button
          variant="outline"
          size="xs"
          onClick={() =>
            openRuleDialog({
              kind: "signal",
              target: { id, name: instrument.name, type: InstrumentType.Stock },
            })
          }
        >
          <Bell />
          {m.instrument.signals.alertNew}
        </Button>
      }
    >
      <ul className="flex flex-col gap-1.5">
        {signals.map((s) => (
          <li key={`${s.kind}:${s.date}`} className="flex items-start gap-2">
            <SignalTone tone={s.tone} />
            <span className="min-w-0 flex-1">{s.text}</span>
            <span className="num text-muted-foreground text-xs">{formatDay(s.date)}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
