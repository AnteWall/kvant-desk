import { createFileRoute, redirect } from "@tanstack/react-router";

import { getStartPage } from "@/lib/briefing";

// The app opens here: on the start page from Settings › General.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: getStartPage() === "portfolio" ? "/portfolio" : "/briefing" });
  },
});
