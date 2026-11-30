import { openUrl } from "@tauri-apps/plugin-opener";
import { cn } from "cn";
import { ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { OrderSide } from "@/lib/avanza/codes";
import type { Instrument } from "@/lib/avanza/instrument";
import { avanzaOrderUrl } from "@/lib/avanza/links";
import { m } from "@/lib/i18n";

/** Hands the order over to Avanza's own order page (@kvant-dev/avanza can't place orders). */
export function TradeInAvanza({
  instrument,
  side,
  quantity,
}: {
  instrument: Instrument;
  side: OrderSide;
  quantity?: number;
}) {
  const url = avanzaOrderUrl(
    instrument.orderbookId,
    instrument.name,
    side,
    instrument.kind === "fund",
    quantity,
  );
  return (
    <Button
      onClick={() => void openUrl(url)}
      className={cn(
        "w-full text-white",
        side === OrderSide.Buy ? "bg-buy hover:bg-buy/90" : "bg-sell hover:bg-sell/90",
      )}
    >
      {(side === OrderSide.Buy ? m.instrument.preTrade.buyIn : m.instrument.preTrade.sellIn)(
        instrument.shortName,
      )}
      <ExternalLink />
    </Button>
  );
}
