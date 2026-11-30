import { createFileRoute } from "@tanstack/react-router";

import { WatchlistPanel } from "@/components/watchlist/watchlist-panel";

export const Route = createFileRoute("/watchlist")({
  component: WatchlistPanel,
});
