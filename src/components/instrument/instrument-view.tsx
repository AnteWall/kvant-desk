import { useSuspenseQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { ArrowLeftRight, PictureInPicture2 } from "lucide-react";

import { AskMenu } from "@/components/ai/ask-menu";
import { InstrumentHeader } from "@/components/instrument/instrument-header";
import { InstrumentSections } from "@/components/instrument/instrument-sections";
import { PriceSection } from "@/components/instrument/price-section";
import { TradeDrawer } from "@/components/instrument/trade-drawer";
import { avanzaFocus, type InstrumentRef } from "@/components/instrument/use-instrument";
import { usePosition } from "@/components/instrument/use-position";
import { useTradeOpen } from "@/components/instrument/use-trade-open";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { instrumentItem } from "@/lib/ai/context";
import { instrumentQuery } from "@/lib/avanza/queries";
import { brokerInstrumentQuery } from "@/lib/broker/queries";
import { m } from "@/lib/i18n";
import { openPopout } from "@/lib/popout";

const onlyAvanza = (id: string): never => {
  throw new Error(`Only Avanza instruments have a page yet: ${id}`);
};

/** One instrument's page, once the broker has found it. */
export function InstrumentView({ instrumentRef: ref }: { instrumentRef: InstrumentRef }) {
  const { data: info } = useSuspenseQuery(brokerInstrumentQuery(ref.id, ref.kind));
  // ponytail: every section below the header still reads Avanza's own types; they move onto
  // the broker model one at a time, and this guard goes when the last one has.
  const focus = avanzaFocus(info) ?? onlyAvanza(ref.id);
  const { data: instrument } = useSuspenseQuery(instrumentQuery(focus.id, focus.type));
  const position = usePosition(info.id);
  const [trade, toggleTrade] = useTradeOpen();
  const inPopout = useRouterState({ select: (s) => s.location.pathname === "/popout" });

  const actions = (
    <>
      {!inPopout && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground"
          aria-label={m.instrument.dossier.popout}
          title={m.instrument.dossier.popout}
          onClick={() => void openPopout(ref.id, info.shortName, info.kind)}
        >
          <PictureInPicture2 />
        </Button>
      )}
      <Button
        variant={trade ? "secondary" : "outline"}
        size="sm"
        aria-pressed={trade}
        title={trade ? m.instrument.page.closeTrade : m.instrument.page.tradeHint}
        onClick={toggleTrade}
      >
        <ArrowLeftRight />
        {m.instrument.page.trade}
        <Kbd>T</Kbd>
      </Button>
    </>
  );

  return (
    <div className="flex h-full min-h-0 gap-1">
      <div className="bg-card @container min-w-0 flex-1 overflow-y-auto rounded-md border">
        <div className="mx-auto flex max-w-6xl flex-col gap-16 px-10 py-10">
          {/* Right-click the header for the instrument's menu: basket, alerts, the assistant. */}
          <AskMenu
            item={instrumentItem(focus.id, info.name, focus.type, info.isin)}
            trigger={
              <div>
                <InstrumentHeader info={info} position={position} actions={actions} />
              </div>
            }
          />
          <PriceSection info={info} instrument={instrument} />
          <InstrumentSections instrument={instrument} position={position} />
        </div>
      </div>
      {trade && <TradeDrawer focus={focus} instrument={instrument} />}
    </div>
  );
}
