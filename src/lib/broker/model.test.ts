import { describe, expect, test } from "vitest";

import { accountId, accountNumber } from "./model/account";
import { parseISIN, periodReturns, type InstrumentId, type ISIN } from "./model/instrument";
import { loginId } from "./model/login";
import { money, sum } from "./model/money";
import { brokerIdOf, instrumentId } from "./registry";

describe("parseISIN", () => {
  test("accepts a well-formed ISIN with a valid check digit, any case or padding", () => {
    expect(parseISIN("US0378331005")).toBe("US0378331005");
    expect(parseISIN(" se0000108656 ")).toBe("SE0000108656");
  });

  test("rejects a wrong check digit, a wrong length and nothing", () => {
    expect(parseISIN("US0378331006")).toBeUndefined();
    expect(parseISIN("SE000010865")).toBeUndefined();
    expect(parseISIN(null)).toBeUndefined();
  });
});

describe("accountNumber", () => {
  test("reads the broker's number from an id, and a bare number from old settings as is", () => {
    expect(accountNumber(accountId(loginId("avanza", "9"), "9001001"))).toBe("9001001");
    expect(accountNumber("9001001")).toBe("9001001");
  });
});

describe("sum", () => {
  test("adds exactly in one currency", () => {
    expect(sum([money(0.1, "SEK"), money(0.2, "SEK")], "SEK").amount.toString()).toBe("0.3");
  });

  test("refuses to mix currencies", () => {
    expect(() => sum([money(1, "SEK"), money(1, "EUR")], "SEK")).toThrow("EUR");
  });
});

describe("instrumentId", () => {
  test("merges by ISIN, and a broker id seen with one resolves to it later", () => {
    const isin = "US0378331005" as ISIN;
    expect(instrumentId({ isin, brokerIds: { avanza: "a1" } })).toBe("isin:US0378331005");
    expect(instrumentId({ brokerIds: { avanza: "a1" } })).toBe("isin:US0378331005");
  });

  test("an id never linked to an ISIN stays local to its broker", () => {
    expect(instrumentId({ brokerIds: { avanza: "a2" } })).toBe("avanza:a2");
  });

  test("needs at least one id", () => {
    expect(() => instrumentId({ brokerIds: {} })).toThrow("ISIN or a broker id");
  });
});

describe("brokerIdOf", () => {
  test("reads a broker-local id, and nothing from an ISIN-based one", () => {
    expect(brokerIdOf("avanza:5247" as InstrumentId, "avanza")).toBe("5247");
    expect(brokerIdOf("isin:SE0000108656" as InstrumentId, "avanza")).toBeUndefined();
  });
});

describe("periodReturns", () => {
  test("returns from each known close, in order, skipping missing and zero closes", () => {
    expect(periodReturns(110, { "1y": 100, "1m": 0, "1w": 88 })).toEqual([
      { period: "1w", ratio: 0.25 },
      { period: "1y", ratio: 0.10000000000000009 },
    ]);
  });
});
