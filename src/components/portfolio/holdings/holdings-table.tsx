import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { Change } from "@/components/common/change";
import { CountryFlag } from "@/components/common/country-flag";
import { DataTable, dataTableColumns, type TableSort } from "@/components/common/data-table";
import { infoHeader } from "@/components/common/info-tip";
import { InstrumentLogo } from "@/components/common/instrument-logo";
import { SignedAmount } from "@/components/common/signed-amount";
import { useColumnPicks } from "@/components/common/use-column-picks";
import { useGroupMenu } from "@/components/portfolio/holdings/use-group-menu";
import { useGroup } from "@/components/portfolio/holdings/use-groups";
import {
  groupKey,
  usePortfolio,
  type Dimension,
  type PortfolioFilter,
} from "@/components/portfolio/use-portfolio";
import { Button } from "@/components/ui/button";
import { useFocusInstrument } from "@/components/workspace/use-focused-instrument";
import { instrumentItem } from "@/lib/ai/context";
import { dividendYields } from "@/lib/avanza/portfolio";
import { stockKeyRatiosQuery } from "@/lib/avanza/queries";
import { avanzaType } from "@/lib/broker/avanza/map";
import type { Position } from "@/lib/broker/model/account";
import { brokerNames } from "@/lib/broker/model/login";
import { sessionLabel } from "@/lib/exchanges";
import { formatInteger, formatShare } from "@/lib/format";
import { holdingsColumns } from "@/lib/holdings-columns";
import { m } from "@/lib/i18n";
import { sections, sortBy, todayRatio, type Holding, type Section } from "@/lib/portfolio";

/** One table row: a section's subtotal, a holding, or one of its positions (expanded). */
type Row = {
  id: string;
  level: "section" | "holding" | "position";
  name: string;
  value: number;
  today: number;
  cost: number;
  gain: number;
  weight: number;
  holding?: Holding;
  section?: Section;
  /** Undefined when there's nothing to expand: one account holds it. */
  expanded?: boolean;
  sector?: string;
  accounts?: string;
  dividendYield?: number;
  /** "63,0 % in USA": how much of a fund the filters cover, when it's only part. */
  exposure?: string;
};

const dash = "–";

const col = dataTableColumns<Row>();
const allColumns = (open: (h: Holding) => void, plain: boolean) =>
  col.columns([
    col.accessor("name", {
      header: m.common.instrument,
      cell: (c) => {
        const { level, holding: h, section, expanded, exposure } = c.row.original;
        if (level === "section")
          return (
            <span className="flex items-baseline gap-2">
              <span className="font-semibold">{c.getValue()}</span>
              <span className="text-muted-foreground text-xs">
                {m.portfolio.table.count(section!.holdings.length)}
              </span>
            </span>
          );
        if (level === "position") return <span className="pl-5">{c.getValue()}</span>;
        return (
          <span className="group/name flex items-center gap-1.5">
            {/* The row itself toggles (click or Enter); the chevron only shows which way. An
                empty one keeps names aligned on rows held in a single account. */}
            <ChevronRight
              aria-hidden
              className={cn(
                "text-muted-foreground size-3.5 shrink-0 transition-transform duration-200 ease-out-quint",
                expanded && "rotate-90",
                expanded === undefined && "invisible",
              )}
            />
            <InstrumentLogo isin={h!.isin} name={c.getValue()} />
            {plain ? (
              // Sector and accounts under the name instead of in columns of their own.
              <span className="flex min-w-0 flex-col">
                <span className="flex items-center gap-1.5">
                  <span className="max-w-64 truncate font-medium">{c.getValue()}</span>
                  <CountryFlag code={h!.country} />
                </span>
                <span className="text-muted-foreground max-w-64 truncate text-xs">
                  {[c.row.original.sector, c.row.original.accounts].filter(Boolean).join(" · ")}
                </span>
              </span>
            ) : (
              <>
                <span className="max-w-48 truncate font-medium">{c.getValue()}</span>
                <CountryFlag code={h!.country} />
              </>
            )}
            {exposure && <span className="text-muted-foreground shrink-0 text-xs">{exposure}</span>}
            {h!.orderbookId && (
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={m.portfolio.table.open(h!.name)}
                title={m.portfolio.table.open(h!.name)}
                onClick={(e) => {
                  // Opening isn't expanding: keep the click from the row.
                  e.stopPropagation();
                  open(h!);
                }}
                className="text-muted-foreground ease-out-quint opacity-0 transition-opacity duration-150 group-hover/name:opacity-100 focus-visible:opacity-100"
              >
                <ArrowUpRight />
              </Button>
            )}
          </span>
        );
      },
    }),
    col.accessor("sector", {
      // Explicit: key-accessor columns carry no `id` on their definition, and the filter below needs one.
      id: "sector",
      header: m.portfolio.holdings.columns.sector,
      meta: { className: "text-muted-foreground max-w-36 truncate" },
    }),
    col.accessor("accounts", {
      id: "accounts",
      header: m.portfolio.holdings.columns.accounts,
      meta: { className: "text-muted-foreground max-w-36 truncate" },
    }),
    col.accessor("value", {
      header: m.common.value,
      cell: (c) => formatInteger(c.getValue()),
      meta: { align: "end", className: "sensitive num font-medium" },
    }),
    col.accessor("weight", {
      id: "weight",
      header: m.portfolio.holdings.columns.weight,
      cell: (c) => formatShare(c.getValue()),
      meta: { align: "end", className: "num" },
    }),
    col.accessor((r) => todayRatio(r), {
      id: "today",
      // The last trading day: "Friday" over a weekend.
      header: () => sessionLabel(new Date()),
      cell: (c) => <Change ratio={c.getValue()} />,
      meta: { align: "end" },
    }),
    col.accessor("gain", {
      id: "profit",
      header: infoHeader(m.portfolio.holdings.columns.profit, m.portfolio.holdings.gainTip),
      cell: (c) => (c.row.original.cost ? <SignedAmount value={c.getValue()} /> : dash),
      meta: { align: "end", className: "sensitive" },
    }),
    col.accessor((r) => (r.cost ? r.gain / r.cost : null), {
      id: "return",
      header: m.common.return,
      cell: (c) => (c.getValue() == null ? dash : <Change ratio={c.getValue()!} />),
      meta: { align: "end" },
    }),
    col.accessor("dividendYield", {
      id: "dividendYield",
      header: m.portfolio.holdings.columns.dividendYield,
      cell: (c) => (c.getValue() ? formatShare(c.getValue()!) : dash),
      meta: { align: "end", className: "num text-muted-foreground" },
    }),
  ]);

const amount = (m: { amount: { toNumber(): number } } | undefined) => m?.amount.toNumber() ?? 0;

// Text columns start A to Z; numbers start largest first.
const textColumns = new Set(["name", "sector", "accounts"]);

/** What a column sorts by. Gain and return are blank without a known cost. */
const sortKey = (column: string) => (r: Row) => {
  switch (column) {
    case "name":
      return r.name;
    case "sector":
      return r.sector;
    case "accounts":
      return r.accounts;
    case "today":
      return todayRatio(r);
    case "profit":
      return r.cost ? r.gain : null;
    case "return":
      return r.cost ? r.gain / r.cost : null;
    case "dividendYield":
      return r.dividendYield;
    default:
      // Value and weight order the same way.
      return r.value;
  }
};

/**
 * Every instrument once, summed over accounts and brokers; expand one to see each account's
 * position. `groupBy` splits the table into sections with subtotals; clicking a section narrows
 * the table to it (`onFilter`). Right-click selected holdings to group them.
 */
export function HoldingsTable({
  filters,
  groupBy,
  onFilter,
  plain = false,
}: {
  filters: readonly PortfolioFilter[];
  groupBy?: Dimension;
  onFilter: (filter: PortfolioFilter) => void;
  /** The simple view's look: no rules, roomier rows, sector and accounts under the name. */
  plain?: boolean;
}) {
  const { positions, holdings, accounts, brokers, classify, exposure } = usePortfolio(filters);
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [sort, setSort] = useState<TableSort>({ column: "value", desc: true });
  const onSort = (column: string) =>
    setSort((s) =>
      s.column === column ? { column, desc: !s.desc } : { column, desc: !textColumns.has(column) },
    );
  const shown = useColumnPicks(holdingsColumns);
  const focus = useFocusInstrument();
  const columns = useMemo(
    () =>
      allColumns((h) => h.orderbookId && focus(h.orderbookId, avanzaType(h.kind)), plain).filter(
        (c) =>
          !(plain && (c.id === "sector" || c.id === "accounts")) &&
          (!(c.id! in holdingsColumns.labels) || shown.includes(c.id!)),
      ),
    [shown, focus, plain],
  );
  const group = useGroup();
  const groupMenu = useGroupMenu();
  const { data: ratios } = useQuery(stockKeyRatiosQuery);

  if (holdings.length === 0) {
    return (
      <p className="text-muted-foreground p-3">
        {filters.length
          ? m.portfolio.filters.empty
          : group
            ? m.portfolio.holdings.groupEmpty(group.name)
            : m.portfolio.holdings.empty}
      </p>
    );
  }

  const total = holdings.reduce((s, h) => s + h.value, 0);
  const weight = (value: number) => (total ? value / total : 0);
  const yields = dividendYields(ratios ?? []);
  const accountName = new Map(accounts.map((a) => [a.id, a]));
  const sector = classify("sector");
  // Look-through filters (a fund in the USA filter by its US part) tag partial holdings.
  const covered = filters.filter((f) => f.dimension === "country" || f.dimension === "sector");
  const partly = (h: Holding) => {
    const x = exposure(h);
    return covered.length && x < 0.995
      ? m.portfolio.table.exposure(formatShare(x), covered.map((f) => f.label).join(" · "))
      : undefined;
  };
  const positionRow = (p: Position): Row => {
    const a = accountName.get(p.accountId);
    const value = amount(p.value);
    const cost = amount(p.cost);
    return {
      id: `${p.accountId}#${p.id}`,
      level: "position",
      // The broker only when there's more than one to tell apart.
      name: [brokers > 1 && a && brokerNames[a.broker], a?.name].filter(Boolean).join(" · "),
      value,
      today: amount(p.today),
      cost,
      gain: cost ? value - cost : 0,
      weight: weight(value),
      dividendYield: yields.get(p.id),
    };
  };
  const holdingRows = (hs: readonly Holding[], prefix: string): Row[] =>
    hs.map((h) => {
      // Only worth expanding when more than one account holds it.
      const expandable = h.positions.length > 1;
      const open = expandable && expanded.has(h.key);
      const row: Row = {
        ...h,
        id: `${prefix}${h.key}`,
        level: "holding",
        holding: h,
        expanded: expandable ? open : undefined,
        weight: weight(h.value),
        sector: sector(h.positions[0]!).label,
        accounts: [...new Set(h.positions.map((p) => accountName.get(p.accountId)?.name))]
          .filter(Boolean)
          .join(", "),
        dividendYield: h.positions.map((p) => yields.get(p.id)).find((y) => y != null),
        exposure: partly(h),
      };
      return row;
    });
  // Sorted at each level, so expanded positions stay under their holding and holdings under
  // their section.
  const ordered = (rs: Row[]) => sortBy(rs, sortKey(sort.column), sort.desc);
  const withPositions = (rs: Row[]) =>
    ordered(rs).flatMap((row) =>
      row.expanded ? [row, ...ordered(row.holding!.positions.map(positionRow))] : [row],
    );

  const rows: Row[] = groupBy
    ? ordered(
        sections(positions, classify(groupBy)).map((s) => ({
          ...s,
          id: `section:${s.key}`,
          level: "section" as const,
          name: s.label,
          section: s,
          weight: weight(s.value),
        })),
      ).flatMap((s) => [
        s,
        ...withPositions(holdingRows(s.section!.holdings, `${s.section!.key}/`)),
      ])
    : withPositions(holdingRows(holdings, ""));

  return (
    <>
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(r) => r.id}
        sort={sort}
        onSort={onSort}
        className={plain ? "[&_td]:py-2.5 [&_th]:pb-1 [&_tr]:border-0" : undefined}
        rowClassName={(r) =>
          r.level === "section"
            ? "bg-muted/40"
            : r.level === "position"
              ? // Unfolds out of its holding: where it came from, not decoration.
                "text-muted-foreground animate-in fade-in slide-in-from-top-1 duration-200 ease-out-quint"
              : undefined
        }
        onRowClick={(r) => {
          if (r.level === "section" && groupBy)
            onFilter({ dimension: groupBy, key: r.section!.key, label: r.section!.label });
          // A holding in one account has nothing to expand: open it instead.
          if (r.holding && r.expanded === undefined && r.holding.orderbookId)
            focus(r.holding.orderbookId, avanzaType(r.holding.kind));
          else if (r.holding)
            setExpanded((s) => {
              const next = new Set(s);
              if (!next.delete(r.holding!.key)) next.add(r.holding!.key);
              return next;
            });
        }}
        askAbout={(r) =>
          r.holding &&
          instrumentItem(r.holding.orderbookId, r.name, avanzaType(r.holding.kind), r.holding.isin)
        }
        rowMenu={(selected) =>
          groupMenu.menu(selected.flatMap((r) => (r.holding ? [groupKey(r.holding)] : [])))
        }
      />
      {groupMenu.dialog}
    </>
  );
}
