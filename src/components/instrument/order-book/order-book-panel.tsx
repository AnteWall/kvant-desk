import { ArrowLeftRight, Layers, ListOrdered, Users } from "lucide-react";
import type { ReactNode } from "react";

import { AsyncBoundary } from "@/components/common/async-boundary";
import { Empty } from "@/components/common/empty";
import { TableSkeleton } from "@/components/common/table-skeleton";
import { BrokersTable } from "@/components/instrument/order-book/brokers-table";
import { LadderTable } from "@/components/instrument/order-book/ladder-table";
import { OrderBookTable } from "@/components/instrument/order-book/order-book-table";
import { TradesTable } from "@/components/instrument/order-book/trades-table";
import type { Focus } from "@/components/instrument/use-instrument";
import { TabbedPanel } from "@/components/layout/tabbed-panel";
import type { Instrument } from "@/lib/avanza/instrument";
import { m } from "@/lib/i18n";

/** Order depth (as a table or a price ladder with your orders), the trade tape (time & sales) and broker statistics. */
export function OrderBookPanel({ focus, instrument }: { focus: Focus; instrument: Instrument }) {
  const fund = instrument.kind === "fund";

  const view = (what: string, table: ReactNode) =>
    fund ? (
      <Empty>{m.instrument.orderBook.fund}</Empty>
    ) : (
      <AsyncBoundary what={what} fallback={<TableSkeleton rows={10} />} resetKey={focus.id}>
        {table}
      </AsyncBoundary>
    );

  return (
    <TabbedPanel
      id="order-book"
      aside={instrument.shortName}
      tabs={[
        {
          value: "depth",
          label: m.instrument.orderBook.depth,
          icon: Layers,
          content: view(m.instrument.orderBook.whatBook, <OrderBookTable focus={focus} />),
        },
        {
          value: "ladder",
          label: m.instrument.orderBook.ladder,
          icon: ListOrdered,
          content: view(m.instrument.orderBook.whatBook, <LadderTable focus={focus} />),
        },
        {
          value: "trades",
          label: m.instrument.orderBook.trades,
          icon: ArrowLeftRight,
          content: view(m.instrument.orderBook.whatTrades, <TradesTable focus={focus} />),
        },
        {
          value: "brokers",
          label: m.instrument.orderBook.brokers,
          icon: Users,
          content: view(m.instrument.orderBook.whatBrokers, <BrokersTable focus={focus} />),
        },
      ]}
    />
  );
}
