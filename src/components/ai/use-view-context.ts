import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useSearch } from "@tanstack/react-router";

import { useInstrumentInView } from "@/components/instrument/use-instrument";
import { pages } from "@/components/layout/pages";
import { useAccount } from "@/components/layout/use-account";
import type { ContextItem } from "@/lib/ai/context";
import { newsFeedQuery } from "@/lib/avanza/queries";
import { m } from "@/lib/i18n";

/**
 * What the user is looking at right now, as context for the assistant: the page, the account
 * the views are scoped to, the instrument whose page is open and the article being read
 * (News). Reads data the page already loaded; it never fetches anything new.
 */
export function useViewContext(): ContextItem[] {
  const pathname = useLocation({ select: (l) => l.pathname });
  const { article } = useSearch({ strict: false }) as { article?: string };
  const account = useAccount();
  const inView = useInstrumentInView();
  const queryClient = useQueryClient();

  const items: ContextItem[] = [];
  const page = pathname.startsWith("/settings")
    ? m.common.settings
    : pages.find((p) => p.to === pathname || pathname.startsWith(`${p.to}/`))?.label;
  if (page) items.push({ kind: "page", label: page });
  if (account.id) items.push({ kind: "account", label: account.label });
  if (inView?.focus) {
    items.push({
      kind: "instrument",
      id: inView.focus.id,
      type: inView.focus.type,
      name: inView.info.shortName,
      isin: inView.info.isin,
    });
  }
  if (pathname === "/news" && article) {
    const item = queryClient
      .getQueryData(newsFeedQuery.queryKey)
      ?.news.find((n) => n.url === article);
    items.push({
      kind: "article",
      url: article,
      title: item?.title ?? m.ai.openArticle,
      external: item?.externalLink ?? false,
    });
  }
  return items;
}
