/** Periods a development covers, ending today. */
export const Period = {
  OneMonth: "1m",
  ThreeMonths: "3m",
  ThisYear: "ytd",
  OneYear: "1y",
  ThreeYears: "3y",
  FiveYears: "5y",
  All: "all",
} as const;
export type Period = (typeof Period)[keyof typeof Period];

// Chart series are plain numbers: they're drawn, not added up as money.
export type Point = { timestamp: number; value: number };

/** How a portfolio developed over a period, one point per day. */
export type Development = {
  /** Holdings plus cash, SEK. */
  value: Point[];
  /** Result since the period start, SEK. */
  absolute: Point[];
  /** Return since the period start, percent units, time-weighted (deposits don't count). */
  relative: Point[];
  /** The broker's own figure for the period (SEK and percent), when it reports one. */
  result?: { absolute: number; relative: number };
};

/** The period's result: the broker's own figure, else the series' last point. */
export function resultOf(d: Development) {
  if (d.result) return d.result;
  const absolute = d.absolute.at(-1)?.value;
  const relative = d.relative.at(-1)?.value;
  return absolute == null || relative == null ? undefined : { absolute, relative };
}

const DAY = 86_400_000;

/** The day a timestamp falls on; noon-shifted so local midnights land on their own day. */
const dayOf = (t: number) => new Date(t + DAY / 2).toISOString().slice(0, 10);

/**
 * Several logins' developments as one portfolio. Values and results add up per day; the return
 * chains each day's value-weighted return, so a big account weighs more than a small one and a
 * login's deposits don't count as gains. One part comes back as it was.
 */
export function mergeDevelopments(parts: readonly Development[]): Development {
  if (parts.length === 1) return parts[0]!;
  const days = new Map<string, number>();
  for (const part of parts)
    for (const p of part.value)
      if (!days.has(dayOf(p.timestamp))) days.set(dayOf(p.timestamp), p.timestamp);
  const timeline = [...days].sort(([a], [b]) => a.localeCompare(b));

  // Each part's last known point on or before each day (0 before it has any).
  const filled = parts.map((part) => {
    const byDay = (points: Point[]) => new Map(points.map((p) => [dayOf(p.timestamp), p.value]));
    const series = [byDay(part.value), byDay(part.absolute), byDay(anchored(part))];
    const last = [0, 0, 0];
    return timeline.map(([day]) => series.map((s, k) => (last[k] = s.get(day) ?? last[k]!)));
  });

  const value: Point[] = [];
  const absolute: Point[] = [];
  const relative: Point[] = [];
  let growth = 1;
  timeline.forEach(([, timestamp], t) => {
    const at = (k: number) => filled.reduce((sum, rows) => sum + rows[t]![k]!, 0);
    if (t > 0) {
      const before = filled.reduce((sum, rows) => sum + rows[t - 1]![0]!, 0);
      const day = filled.reduce((sum, rows) => {
        const [prevValue, , prevRel] = rows[t - 1]!;
        const rel = rows[t]![2]!;
        const weight = before ? prevValue! / before : 0;
        return sum + weight * ((1 + rel / 100) / (1 + prevRel! / 100) - 1);
      }, 0);
      growth *= 1 + day;
    }
    value.push({ timestamp, value: at(0) });
    absolute.push({ timestamp, value: at(1) });
    relative.push({ timestamp, value: (growth - 1) * 100 });
  });
  // SEK results add up; the percentage is the chained return, which ends on the brokers' own.
  const results = parts.map(resultOf);
  const combined = relative.at(-1)?.value;
  return {
    value,
    absolute,
    relative,
    ...(combined != null &&
      results.every(Boolean) && {
        result: { absolute: results.reduce((s, r) => s + r!.absolute, 0), relative: combined },
      }),
  };
}

/**
 * A part's return series bent to end on the broker's own figure for the period (Avanza's chart
 * and its headline differ slightly), spreading the difference evenly over the days.
 */
function anchored(part: Development): Point[] {
  const last = part.relative.at(-1)?.value;
  if (!part.result || last == null) return part.relative;
  const f = (1 + part.result.relative / 100) / (1 + last / 100);
  const n = part.relative.length - 1;
  return part.relative.map((p, k) => ({
    timestamp: p.timestamp,
    value: ((1 + p.value / 100) * f ** (n ? k / n : 1) - 1) * 100,
  }));
}

/**
 * `series` read on each of `days`' days. Brokers can send series at different steps and hours,
 * so they're matched by day, not position; a day without a point reuses the nearest earlier one,
 * or the first.
 */
export function alignTo(days: readonly Point[], series: readonly Point[]): Point[] {
  const byDay = new Map(series.map((p) => [dayOf(p.timestamp), p.value]));
  let last = series[0]?.value ?? 0;
  return days.map((p) => {
    last = byDay.get(dayOf(p.timestamp)) ?? last;
    return { timestamp: p.timestamp, value: last };
  });
}

/** The money put in each day: the value less what it earned since the period's start. */
export function putInSeries(d: Development): Point[] {
  const earned = alignTo(d.value, d.absolute);
  return d.value.map((p, i) => ({ timestamp: p.timestamp, value: p.value - earned[i]!.value }));
}
