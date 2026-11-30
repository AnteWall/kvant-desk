import type { AvanzaClient, PerformancePeriod } from "@kvant-dev/avanza";

import { Period, type Development } from "../development";
import type { Login } from "../model/login";
import type { BrokerProvider } from "../provider";
import { toAccount, toPositions } from "./map";

const periods: Record<Period, PerformancePeriod> = {
  [Period.OneMonth]: "ONE_MONTH",
  [Period.ThreeMonths]: "THREE_MONTHS",
  [Period.ThisYear]: "THIS_YEAR",
  [Period.OneYear]: "ONE_YEAR",
  [Period.ThreeYears]: "THREE_YEARS",
  [Period.FiveYears]: "FIVE_YEARS",
  [Period.All]: "ALL_TIME",
};

export function avanzaProvider(client: AvanzaClient, login: Login): BrokerProvider {
  return {
    login,
    accounts: async (signal) =>
      (await client.performance.totalValues(undefined, signal)).accounts.map((a) =>
        toAccount(a, login.id),
      ),
    positions: async (signal) =>
      toPositions(await client.positions.list(undefined, signal), login.id),
    development: async (period, accounts, signal) => {
      const accountIds = accounts?.map((a) => a.number);
      const [chart, totals] = await Promise.all([
        client.performance.chart(periods[period], { accountIds }, signal),
        // Avanza's own result for the period, as its site shows it.
        client.performance.totalValues(accountIds, signal),
      ]);
      const points = (s: typeof chart.valueSeries) =>
        s.map((p) => ({ timestamp: p.timestamp, value: p.performance.value }));
      const total = totals.totalDevelopment[periods[period]];
      return {
        value: points(chart.valueSeries),
        absolute: points(chart.absoluteSeries),
        relative: points(chart.relativeSeries),
        ...(total && {
          result: { absolute: total.absolute.value, relative: total.relative.value },
        }),
      } satisfies Development;
    },
  };
}
