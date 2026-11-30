import type { InstrumentNewsArticle } from "@kvant-dev/avanza";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { DataTable, dataTableColumns } from "@/components/common/data-table";
import { Empty } from "@/components/common/empty";
import { useOpenArticle } from "@/components/news/use-open-article";
import { Button } from "@/components/ui/button";
import { articleItem } from "@/lib/ai/context";
import { instrumentNewsQuery } from "@/lib/avanza/queries";
import { formatDateTime } from "@/lib/format";
import { m } from "@/lib/i18n";

const PAGE = 8;

const col = dataTableColumns<InstrumentNewsArticle>();
const columns = col.columns([
  col.accessor("timePublishedMillis", {
    header: m.instrument.news.published,
    cell: (c) => formatDateTime(c.getValue()),
    meta: { className: "num w-32 text-muted-foreground" },
  }),
  col.accessor("headline", {
    header: m.instrument.news.headline,
    // Wraps, so a long headline stays inside its half of the page.
    meta: { className: "font-medium whitespace-normal" },
  }),
  col.accessor("newsSource", {
    header: m.instrument.news.source,
    meta: { className: "text-muted-foreground" },
  }),
]);

/** News about one instrument, newest first, a page of eight at a time; a row opens the article. Suspends. */
export function InstrumentNews({ orderbookId }: { orderbookId: string }) {
  const { data } = useSuspenseQuery(instrumentNewsQuery(orderbookId));
  const open = useOpenArticle();
  const [page, setPage] = useState(0);

  const total = data.articles.length;
  if (total === 0) return <Empty>{m.instrument.news.empty}</Empty>;
  const pages = Math.ceil(total / PAGE);
  const from = page * PAGE;
  return (
    <div className="flex flex-col gap-2">
      <DataTable
        columns={columns}
        data={data.articles.slice(from, from + PAGE)}
        getRowId={(a) => a.fullArticleLink}
        onRowClick={(a) => open(a.fullArticleLink, a.externalLink)}
        askAbout={(a) => articleItem(a.fullArticleLink, a.headline, a.externalLink)}
      />
      {pages > 1 && (
        <div className="flex items-center justify-end gap-1">
          <span className="text-muted-foreground num mr-2 text-xs">
            {m.instrument.news.range(from + 1, Math.min(from + PAGE, total), total)}
          </span>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={m.instrument.news.newer}
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={m.instrument.news.older}
            disabled={page === pages - 1}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}
