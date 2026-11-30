import Big from "big.js";
import { describe, expect, test } from "vitest";

import { accountId, type Position } from "./broker/model/account";
import type { InstrumentId, ISIN } from "./broker/model/instrument";
import { loginId } from "./broker/model/login";
import { money } from "./broker/model/money";
import { applyFilters, exposureShare, sections, sortBy, todayRatio, toHoldings } from "./portfolio";

const login = loginId("avanza", "9");
const isk = accountId(login, "1");
const kf = accountId(login, "2");

const position = (
  instrument: string,
  account: typeof isk,
  value: number,
  cost?: number,
  today = 0,
): Position => ({
  id: `${instrument}@${account}`,
  accountId: account,
  instrument: instrument as InstrumentId,
  isin: instrument.startsWith("isin:") ? (instrument.slice(5) as ISIN) : undefined,
  name: instrument,
  kind: "stock",
  listing: { currency: "USD", brokerIds: { avanza: `ob-${instrument}` } },
  volume: new Big(1),
  value: money(value, "SEK"),
  cost: cost == null ? undefined : money(cost, "SEK"),
  today: money(today, "SEK"),
});

const apple = "isin:US0378331005";
const positions = [
  position(apple, isk, 100.1, 80, 1.1),
  position(apple, kf, 200.2, 150, 2.2),
  position("avanza:x", kf, 50, undefined, -1),
];

describe("toHoldings", () => {
  test("merges an instrument's positions across accounts, largest first", () => {
    const [a, x] = toHoldings(positions);
    expect(a).toMatchObject({
      key: apple,
      country: "US",
      currency: "USD",
      orderbookId: `ob-${apple}`,
      value: 300.3,
      today: 3.3,
      cost: 230,
      gain: 70.3,
    });
    expect(a!.positions).toHaveLength(2);
    expect(x).toMatchObject({ key: "avanza:x", country: undefined, cost: 0, gain: 0 });
  });

  test("the flag is the market's country, else the issuer's from the ISIN", () => {
    const listed = {
      ...position(apple, isk, 1),
      listing: { country: "SE", currency: "SEK", brokerIds: {} },
    };
    expect(toHoldings([listed])[0]!.country).toBe("SE");
  });

  test("gain only counts positions with a known cost", () => {
    const [h] = toHoldings([position(apple, isk, 100, 80), position(apple, kf, 100)]);
    expect(h).toMatchObject({ value: 200, cost: 80, gain: 20 });
  });
});

describe("sections", () => {
  test("splits positions by a dimension, so one instrument can land in two sections", () => {
    const byAccount = sections(positions, (p) => ({ key: p.accountId, label: p.accountId }));
    expect(byAccount.map((s) => [s.key, s.value, s.holdings.length])).toEqual([
      [kf, 250.2, 2],
      [isk, 100.1, 1],
    ]);
  });
});

describe("applyFilters", () => {
  test("keeps the positions inside every filter", () => {
    const share = (f: { key: string }, p: Position) => (p.accountId === f.key ? 1 : 0);
    const kept = applyFilters(positions, [{ dimension: "account", key: kf, label: "KF" }], share);
    expect(kept.map((p) => p.value.amount.toNumber())).toEqual([200.2, 50]);
    expect(applyFilters(positions, [], share)).toHaveLength(3);
  });

  test("a fund counts when part of it is inside, by key or by name", () => {
    const fund = [
      { key: "US", name: "USA", weight: 0.6 },
      { key: "US", name: "USA", weight: 0.03 },
      { name: "Teknik", weight: 0.2 },
    ];
    expect(exposureShare(fund, "US")).toBeCloseTo(0.63);
    expect(exposureShare(fund, "Teknik")).toBeCloseTo(0.2);
    expect(exposureShare(fund, "SE")).toBe(0);
  });
});

test("today's change is a ratio of yesterday's value", () => {
  expect(todayRatio({ value: 110, today: 10 })).toBeCloseTo(0.1);
  expect(todayRatio({ value: 0, today: 0 })).toBe(0);
});

describe("sortBy", () => {
  const rows = [{ k: 2 }, { k: null }, { k: 10 }, { k: 1 }];
  test("orders numbers either way, blanks last both times", () => {
    expect(sortBy(rows, (r) => r.k, true).map((r) => r.k)).toEqual([10, 2, 1, null]);
    expect(sortBy(rows, (r) => r.k, false).map((r) => r.k)).toEqual([1, 2, 10, null]);
  });

  test("orders text the Swedish way (å ä ö after z)", () => {
    const names = ["Ö", "A", "Z", "Å"].map((k) => ({ k }));
    expect(sortBy(names, (r) => r.k, false).map((r) => r.k)).toEqual(["A", "Z", "Å", "Ö"]);
  });
});
