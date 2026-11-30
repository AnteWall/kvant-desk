import { AsyncBoundary } from "@/components/common/async-boundary";
import { ColumnsMenu } from "@/components/common/columns-menu";
import { TableSkeleton } from "@/components/common/table-skeleton";
import { useTab } from "@/components/common/use-tab";
import { FilterChips } from "@/components/portfolio/holdings/filter-chips";
import { GroupByMenu } from "@/components/portfolio/holdings/group-by-menu";
import { HoldingsTable } from "@/components/portfolio/holdings/holdings-table";
import { Tile } from "@/components/portfolio/simple/tile";
import { dimensions, type PortfolioFilter } from "@/components/portfolio/use-portfolio";
import { holdingsColumns } from "@/lib/holdings-columns";
import { m } from "@/lib/i18n";
import { setTab } from "@/lib/tabs";

// Remembered across restarts in the tabs store, like a panel's open tab.
const groupById = "portfolio-group-by";

/**
 * Every holding, in sections by sector, country, account… when grouped. Clicking a section
 * narrows to it. `filters` come from
 * the allocation details or a clicked sector; the chips undo them.
 */
export function HoldingsList({
  filters,
  onFilters,
}: {
  filters: PortfolioFilter[];
  onFilters: (filters: PortfolioFilter[]) => void;
}) {
  const saved = useTab(groupById);
  const groupBy = dimensions.find((d) => d === saved);
  return (
    <Tile
      title={m.portfolio.simple.holdings.title}
      actions={
        <>
          <GroupByMenu value={groupBy} onChange={(d) => setTab(groupById, d ?? "none")} />
          <ColumnsMenu picks={holdingsColumns} />
        </>
      }
    >
      <FilterChips filters={filters} onChange={onFilters} className="border-0 p-0" />
      <AsyncBoundary
        what={m.portfolio.holdings.loading.holdings}
        fallback={<TableSkeleton rows={8} columns={7} />}
      >
        <HoldingsTable
          plain
          filters={filters}
          groupBy={groupBy}
          onFilter={(f) =>
            !filters.some((x) => x.dimension === f.dimension && x.key === f.key) &&
            onFilters([...filters, f])
          }
        />
      </AsyncBoundary>
    </Tile>
  );
}
