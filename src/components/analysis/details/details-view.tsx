import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  CalendarRange,
  Coins,
  Gauge,
  HandCoins,
  Receipt,
  Sigma,
  Wallet,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { AccountsTable } from "@/components/analysis/details/accounts-table";
import { DividendsTable } from "@/components/analysis/details/dividends-table";
import { IntradayChart } from "@/components/analysis/details/intraday/intraday-chart";
import { KeyFigures } from "@/components/analysis/details/key-figures";
import {
  KeyRatioChart,
  keyRatios,
  type KeyRatio,
} from "@/components/analysis/details/key-ratio-chart";
import { PaidDividendsTable } from "@/components/analysis/details/paid-dividends-table";
import { TransactionsTable } from "@/components/analysis/details/transactions-table";
import { YearPanel } from "@/components/analysis/details/year-panel";
import { AsyncBoundary } from "@/components/common/async-boundary";
import { Change } from "@/components/common/change";
import { Segmented } from "@/components/common/segmented";
import { SignedAmount } from "@/components/common/signed-amount";
import { Skeleton } from "@/components/common/skeleton";
import { TableSkeleton } from "@/components/common/table-skeleton";
import { useTab } from "@/components/common/use-tab";
import { useAccount } from "@/components/layout/use-account";
import { TabbedPanel } from "@/components/workspace/tabbed-panel";
import { totalValuesQuery } from "@/lib/avanza/queries";
import { m } from "@/lib/i18n";

const id = "analysis-details";
const chartSkeleton = <Skeleton className="h-full min-h-32 w-full rounded-md opacity-60" />;
const table = (what: string, rows: number, columns: number, content: ReactNode) => (
  <AsyncBoundary what={what} fallback={<TableSkeleton rows={rows} columns={columns} />}>
    {content}
  </AsyncBoundary>
);

/**
 * The account details that used to sit under the portfolio's holdings: transactions, dividends,
 * the year, accounts, key figures, today's development and key ratios. Avanza only, as before.
 */
// ponytail: moved as they were; normalize each over the broker model when Analysis is overhauled.
export function DetailsView() {
  const account = useAccount();
  const tab = useTab(id);
  const [ratio, setRatio] = useState<KeyRatio>("sharpeRatios");
  const { data: totals } = useQuery(totalValuesQuery);
  const today = totals?.totalDevelopment.TODAY;
  return (
    <TabbedPanel
      id={id}
      aside={
        tab === "today" ? (
          today && (
            <span className="flex items-center gap-2">
              <SignedAmount
                value={today.absolute.value}
                className="sensitive text-foreground font-medium"
              />
              <Change ratio={today.relative.value / 100} />
            </span>
          )
        ) : tab === "ratios" ? (
          <Segmented
            label={m.portfolio.performance.keyRatio}
            options={keyRatios}
            value={ratio}
            onChange={setRatio}
          />
        ) : (
          account.label
        )
      }
      tabs={[
        {
          value: "transactions",
          label: m.portfolio.holdings.tabs.transactions,
          icon: Receipt,
          content: table(m.portfolio.holdings.loading.transactions, 8, 8, <TransactionsTable />),
        },
        {
          value: "dividends",
          label: m.portfolio.holdings.tabs.dividends,
          icon: HandCoins,
          content: table(m.portfolio.holdings.loading.dividends, 6, 7, <DividendsTable />),
        },
        {
          value: "paid",
          label: m.portfolio.holdings.tabs.paid,
          icon: Coins,
          content: table(m.portfolio.holdings.loading.paid, 6, 5, <PaidDividendsTable />),
        },
        {
          value: "year",
          label: m.portfolio.holdings.tabs.year,
          icon: CalendarRange,
          content: <YearPanel />,
        },
        {
          value: "accounts",
          label: m.portfolio.holdings.tabs.accounts,
          icon: Wallet,
          content: table(m.portfolio.holdings.loading.accounts, 4, 6, <AccountsTable />),
        },
        {
          value: "figures",
          label: m.portfolio.holdings.tabs.figures,
          icon: Sigma,
          content: table(m.portfolio.holdings.loading.figures, 4, 4, <KeyFigures />),
        },
        {
          value: "today",
          label: m.portfolio.performance.tabs.today,
          icon: Activity,
          content: (
            <AsyncBoundary what={m.portfolio.performance.loading.today} fallback={chartSkeleton}>
              <IntradayChart />
            </AsyncBoundary>
          ),
        },
        {
          value: "ratios",
          label: m.portfolio.performance.tabs.ratios,
          icon: Gauge,
          content: (
            <div className="h-full p-3">
              <AsyncBoundary what={m.portfolio.performance.loading.ratios} fallback={chartSkeleton}>
                <KeyRatioChart ratio={ratio} />
              </AsyncBoundary>
            </div>
          ),
        },
      ]}
    />
  );
}
