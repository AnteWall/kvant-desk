import { describe, expect, test } from "vitest";

import { mergeDevelopments, putInSeries, resultOf, type Development } from "./development";

const DAY = 86_400_000;
const t0 = Date.parse("2026-01-05T00:00:00");
/** A development from per-day values and returns (percent since the start). */
const dev = (rows: [value: number, returnPct: number][], start = 0): Development => ({
  value: rows.map(([v], i) => ({ timestamp: t0 + (start + i) * DAY, value: v })),
  absolute: rows.map(([v], i) => ({ timestamp: t0 + (start + i) * DAY, value: v - rows[0]![0] })),
  relative: rows.map(([, r], i) => ({ timestamp: t0 + (start + i) * DAY, value: r })),
});

describe("mergeDevelopments", () => {
  test("one login's development comes back as it was", () => {
    const one = dev([
      [100, 0],
      [110, 10],
    ]);
    expect(mergeDevelopments([one])).toBe(one);
  });

  test("values and results add up; the return weighs each login by its size", () => {
    // A big account up 10 %, a small one down 10 % the same day.
    const merged = mergeDevelopments([
      dev([
        [900, 0],
        [990, 10],
      ]),
      dev([
        [100, 0],
        [90, -10],
      ]),
    ]);
    expect(merged.value.map((p) => p.value)).toEqual([1000, 1080]);
    expect(merged.absolute.map((p) => p.value)).toEqual([0, 80]);
    expect(merged.relative[1]!.value).toBeCloseTo(8); // 0.9 × 10 % + 0.1 × −10 %
  });

  test("a login with a shorter history joins on its first day without a jump", () => {
    const merged = mergeDevelopments([
      dev([
        [100, 0],
        [110, 10],
        [121, 21],
      ]),
      // Opened on day two, with its own return already at 50 % in the source's series.
      dev(
        [
          [100, 50],
          [100, 50],
        ],
        1,
      ),
    ]);
    expect(merged.value.map((p) => p.value)).toEqual([100, 210, 221]);
    // Day two: only the first login had money the day before → +10 %.
    // Day three: first +10 % (110 of 210), second 0 % (100 of 210) → +5.24 %.
    expect(merged.relative[1]!.value).toBeCloseTo(10);
    expect(merged.relative[2]!.value).toBeCloseTo((1.1 * (1 + (110 / 210) * 0.1) - 1) * 100);
  });

  test("each broker's own result passes through alone, and adds up in SEK when merged", () => {
    const avanza = {
      ...dev([
        [900, 0],
        [990, 10],
      ]),
      result: { absolute: 95, relative: 10.5 },
    };
    const nordnet = {
      ...dev([
        [100, 0],
        [90, -10],
      ]),
      result: { absolute: -10, relative: -10 },
    };
    expect(resultOf(mergeDevelopments([avanza]))).toEqual({ absolute: 95, relative: 10.5 });
    const merged = resultOf(mergeDevelopments([avanza, nordnet]));
    expect(merged?.absolute).toBe(85);
    // The chain runs on Avanza's own 10.5 %, not its chart's 10 %: 0.9 × 10.5 % + 0.1 × −10 %.
    expect(merged?.relative).toBeCloseTo(8.45);
    // Without a broker figure, the series' last point.
    expect(
      resultOf(
        dev([
          [100, 0],
          [104, 4],
        ]),
      ),
    ).toEqual({ absolute: 4, relative: 4 });
  });
});

describe("putInSeries", () => {
  const day = (n: number) => Date.UTC(2026, 0, n);
  test("matches results by day, carrying the last one over days without", () => {
    const d: Development = {
      value: [1, 2, 3, 4].map((n) => ({ timestamp: day(n), value: 100 + n * 10 })),
      // Every other day, and stamped at another hour.
      absolute: [
        { timestamp: day(1) + 3_600_000, value: 0 },
        { timestamp: day(3) + 3_600_000, value: 15 },
      ],
      relative: [],
    };
    expect(putInSeries(d).map((p) => p.value)).toEqual([110, 120, 115, 125]);
  });
});
