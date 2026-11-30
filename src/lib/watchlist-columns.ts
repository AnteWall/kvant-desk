import { m } from "@/lib/i18n";

import { columnPicks } from "./column-picks";

// Which quote columns the watchlist shows besides instrument and last price. Widen the panel
// and add bid, ask, spread… to use it as a quote board.
const labels = {
  change: "+/- %",
  changeAbs: m.instrument.watchlist.columns.changeAbs,
  bid: m.instrument.watchlist.columns.bid,
  ask: m.instrument.watchlist.columns.ask,
  spread: m.instrument.watchlist.columns.spread,
  high: m.common.high,
  low: m.common.low,
  close: m.instrument.watchlist.columns.prevClose,
  volume: m.common.volume,
  turnover: m.common.turnover,
};

export const watchlistColumns = columnPicks<keyof typeof labels>(
  "watchlist-columns",
  labels,
  () => ["change", "volume"],
);
