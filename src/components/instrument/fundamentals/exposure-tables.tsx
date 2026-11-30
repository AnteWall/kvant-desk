import { X } from "lucide-react";
import { useState } from "react";

import { CountryFlag } from "@/components/common/country-flag";
import { DataTable, dataTableColumns } from "@/components/common/data-table";
import { useOpenInstrument } from "@/components/instrument/use-instrument";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatShare } from "@/lib/format";
import { m } from "@/lib/i18n";

/** One line of a fund's or ETF's breakdown; `weight` is a fraction (0.05 = 5 %). */
export type ExposureRow = {
  name: string;
  weight: number;
  countryCode?: string;
  orderbookId?: string;
  type?: string;
};

const col = dataTableColumns<ExposureRow>();
const weightColumns = (header: string) =>
  col.columns([
    col.accessor("name", {
      header,
      cell: (c) => (
        <span className="flex items-center gap-1.5">
          <span className="font-medium">{c.getValue()}</span>
          <CountryFlag code={c.row.original.countryCode} />
        </span>
      ),
    }),
    col.accessor("weight", {
      header: m.common.weight,
      cell: (c) => formatShare(c.getValue()),
      meta: { align: "end", className: "num font-medium" },
    }),
  ]);
const holdingColumns = weightColumns(m.common.holdings);
const countryColumns = weightColumns(m.instrument.fund.countries);
const sectorColumns = weightColumns(m.instrument.fund.sectors);

const byWeight = (rows: readonly ExposureRow[]) => [...rows].sort((a, b) => b.weight - a.weight);

/**
 * Largest holdings, countries and sectors side by side. The filter narrows all three by name;
 * picking a country narrows the holdings to it. Holdings open their own page.
 */
export function ExposureTables({
  holdings,
  countries,
  sectors,
}: {
  holdings: readonly ExposureRow[];
  countries: readonly ExposureRow[];
  sectors: readonly ExposureRow[];
}) {
  const open = useOpenInstrument();
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState<ExposureRow>();
  const q = query.trim().toLocaleLowerCase();
  const named = (r: ExposureRow) => !q || r.name.toLocaleLowerCase().includes(q);
  const shown = byWeight(holdings).filter(
    (h) => named(h) && (!country || h.countryCode === country.countryCode),
  );
  const filtered = !!q || !!country;
  const share = shown.reduce((s, h) => s + h.weight, 0);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={m.instrument.fund.filter}
          aria-label={m.instrument.fund.filter}
          className="h-7 w-72"
        />
        {country && (
          <Button variant="secondary" size="xs" onClick={() => setCountry(undefined)}>
            <CountryFlag code={country.countryCode} />
            {m.instrument.fund.inCountry(country.name)}
            <X aria-label={m.instrument.fund.clearCountry} />
          </Button>
        )}
        {filtered && (
          <span className="text-muted-foreground num text-xs">
            {m.instrument.fund.matches(shown.length, formatShare(share))}
          </span>
        )}
      </div>
      <div className="grid divide-y @4xl:grid-cols-[2fr_1fr_1fr] @4xl:divide-x @4xl:divide-y-0">
        {holdings.length > 0 && (
          <DataTable
            columns={holdingColumns}
            data={shown}
            getRowId={(h) => h.orderbookId ?? h.name}
            onRowClick={(h) => h.orderbookId && open(h.orderbookId, h.type)}
          />
        )}
        {countries.length > 0 && (
          <DataTable
            columns={countryColumns}
            data={byWeight(countries).filter(named)}
            getRowId={(c) => c.name}
            selectedRowId={country?.name}
            // Clickable only when holdings say where they are; a country without a code
            // (Avanza's "other") can't match any.
            onRowClick={
              holdings.some((h) => h.countryCode)
                ? (c) => c.countryCode && setCountry(country?.name === c.name ? undefined : c)
                : undefined
            }
          />
        )}
        {sectors.length > 0 && (
          <DataTable
            columns={sectorColumns}
            data={byWeight(sectors).filter(named)}
            getRowId={(c) => c.name}
          />
        )}
      </div>
    </div>
  );
}
