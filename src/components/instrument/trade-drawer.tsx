import { LiveFeed } from "@/components/instrument/live-feed";
import { OrderBookPanel } from "@/components/instrument/order-book/order-book-panel";
import { PreTradePanel } from "@/components/instrument/pre-trade/pre-trade-panel";
import type { Focus } from "@/components/instrument/use-instrument";
import type { Instrument } from "@/lib/avanza/instrument";

/**
 * The trading tools beside the page: order depth, ladder, trades and brokers over a pre-trade
 * estimate. Streams the book and the tape only while it's open.
 */
export function TradeDrawer({ focus, instrument }: { focus: Focus; instrument: Instrument }) {
  return (
    <aside className="flex w-[26rem] shrink-0 flex-col gap-1">
      <LiveFeed focus={focus} />
      <div className="min-h-0 flex-[3]">
        <OrderBookPanel focus={focus} instrument={instrument} />
      </div>
      <div className="min-h-0 flex-[2]">
        <PreTradePanel focus={focus} instrument={instrument} />
      </div>
    </aside>
  );
}
