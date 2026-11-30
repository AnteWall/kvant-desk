import { areaY, crosshair, defineChart, lineY } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { useMemo } from "react";

import { crosshairLabel, type ChartPoint } from "@/components/common/price-chart";
import { formatAs, formatCompact, formatDate, formatInteger, formatPercent } from "@/lib/format";
import { m } from "@/lib/i18n";

const YEAR = 365 * 86_400_000;

/**
 * The portfolio's value over time, made to sit wide and short: a line over a brand gradient,
 * with the money put in as a muted dashed line under it. Ticks are months (or month and year
 * over long spans) and compact amounts. `putIn` and `relative` share `points`' timestamps.
 */
export function PerformanceChart({
  points,
  putIn = [],
  relative = [],
}: {
  points: readonly ChartPoint[];
  putIn?: readonly ChartPoint[];
  /** The return so far (percent units), shown in the tooltip beside the value. */
  relative?: readonly ChartPoint[];
}) {
  const definition = useMemo(() => {
    const span = (points.at(-1)?.timestamp ?? 0) - (points[0]?.timestamp ?? 0);
    const tick = (t: number) => formatAs(t, span > YEAR ? "MMM yy" : "d MMM");
    const putInAt = new Map(putIn.map((p) => [p.timestamp, p.value]));
    const relativeAt = new Map(relative.map((p) => [p.timestamp, p.value]));
    // Each point carries the day's return and money put in too: hover finds one mark's point,
    // and the tooltip shows them all.
    const rows = points.map((p) => ({
      ...p,
      putIn: putInAt.get(p.timestamp),
      relative: relativeAt.get(p.timestamp),
    }));
    const baseline = Math.min(...points.map((p) => p.value), ...putIn.map((p) => p.value));
    return defineChart({
      marks: [
        areaY(rows, { x: "timestamp", y1: baseline, y2: "value", fill: "url(#value-fill)" }),
        lineY(
          putIn.map((p) => ({ timestamp: p.timestamp, putIn: p.value })),
          {
            x: "timestamp",
            y: "putIn",
            stroke: "var(--muted-foreground)",
            strokeWidth: 1.5,
            strokeDasharray: "4 3",
          },
        ),
        lineY(rows, { x: "timestamp", y: "value", stroke: "var(--brand)", strokeWidth: 1.5 }),
        crosshair({
          x: crosshairLabel(formatDate),
          y: crosshairLabel(formatCompact),
          strokeDasharray: "2 2",
        }),
      ],
      scales: {
        x: {
          scale: scaleLinear,
          axis: { line: false, ticks: { count: 6, line: false, format: tick } },
        },
        y: {
          scale: scaleLinear,
          nice: true,
          grid: true,
          axis: { line: false, ticks: { count: 4, line: false, format: formatCompact } },
        },
      },
      gradients: [
        {
          id: "value-fill",
          x1: 0,
          y1: 1,
          x2: 0,
          y2: 0,
          stops: [
            { offset: 0, color: "var(--brand)", opacity: 0 },
            { offset: 1, color: "var(--brand)", opacity: 0.25 },
          ],
        },
      ],
      clip: true,
      focus: "group-x",
      tooltip: {
        use: tooltip,
        content: (hovered) => {
          const day = hovered
            .map((p) => p.datum as Partial<(typeof rows)[number]>)
            .find((d) => d.value != null);
          if (day?.value == null || day.timestamp == null) return { title: "", rows: [] };
          const { value, relative: ret, putIn: added } = day;
          return {
            title: formatDate(day.timestamp),
            rows: [
              { label: m.common.value, value: formatInteger(value), color: "var(--brand)" },
              ...(ret == null
                ? []
                : [
                    {
                      label: m.common.return,
                      value: formatPercent(ret / 100),
                      color: ret < 0 ? "var(--down)" : "var(--up)",
                    },
                  ]),
              ...(added == null
                ? []
                : [
                    {
                      label: m.portfolio.simple.putIn,
                      value: formatInteger(added),
                      color: "var(--muted-foreground)",
                    },
                  ]),
            ],
          };
        },
      },
    });
  }, [points, putIn, relative]);

  return (
    <Chart
      definition={definition}
      ariaLabel={m.portfolio.lens.performance}
      className="num text-muted-foreground text-xs"
      style={{ height: "100%" }}
    />
  );
}
