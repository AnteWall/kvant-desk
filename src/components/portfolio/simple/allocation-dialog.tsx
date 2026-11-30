import { useState } from "react";

import { AsyncBoundary } from "@/components/common/async-boundary";
import { Segmented } from "@/components/common/segmented";
import { TableSkeleton } from "@/components/common/table-skeleton";
import {
  AllocationView,
  allocationViews,
  type AllocationViewKind,
} from "@/components/portfolio/allocation/allocation-view";
import type { PortfolioFilter } from "@/components/portfolio/use-portfolio";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { m } from "@/lib/i18n";

/**
 * Every way of slicing the money, for when the bar isn't enough. Picking an industry, country,
 * type or currency closes it and narrows the holdings list to that slice.
 */
export function AllocationDialog({
  open,
  onClose,
  onFilter,
}: {
  open: boolean;
  onClose: () => void;
  onFilter: (filter: PortfolioFilter) => void;
}) {
  const [view, setView] = useState<AllocationViewKind>("sector");
  const labels = m.portfolio.allocation.tabs;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="gap-5 p-6 sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="text-base">{m.portfolio.simple.money.title}</DialogTitle>
          <DialogDescription>{m.portfolio.simple.money.detailsHint}</DialogDescription>
        </DialogHeader>
        <Segmented
          label={m.portfolio.lens.dimension}
          value={view}
          onChange={setView}
          options={allocationViews.map((v) => ({ value: v, label: labels[v] }))}
          className="self-start"
        />
        {/* A fixed height: switching views doesn't make the dialog jump. */}
        <div className="h-[min(36rem,65vh)] overflow-y-auto">
          <AsyncBoundary
            what={m.portfolio.allocation.loading[view]}
            fallback={<TableSkeleton rows={8} columns={3} />}
          >
            <AllocationView
              view={view}
              filters={[]}
              onFilter={(f) => {
                onFilter(f);
                onClose();
              }}
            />
          </AsyncBoundary>
        </div>
      </DialogContent>
    </Dialog>
  );
}
