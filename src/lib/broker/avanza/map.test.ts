import type { PositionListResponse, TotalValuesAccount } from "@kvant-dev/avanza";
import { describe, expect, test } from "vitest";

import type { Instrument } from "@/lib/avanza/instrument";

import { loginId } from "../model/login";
import { accountKind, toAccount, toInstrumentInfo, toPositions } from "./map";

const login = loginId("avanza", "9");
const amount = (value: number, unit = "SEK") => ({
  value,
  unit,
  unitType: "MONETARY",
  decimalPrecision: 2,
});
const account = {
  id: "1",
  type: "INVESTERINGSSPARKONTO",
  name: "ISK",
  urlParameterId: "u",
  hasCredit: false,
};

const position = (name: string, isin: string | null, orderbook: object | null, extra = {}) => ({
  id: name,
  account,
  instrument: {
    id: `i-${name}`,
    type: "STOCK",
    name,
    currency: "USD",
    isin,
    orderbook,
    volumeFactor: 1,
  },
  volume: amount(10, ""),
  value: amount(1000),
  ...extra,
});

/** One position through `toPositions`, in the list Avanza would put it in. */
const mapOne = (p: ReturnType<typeof position>) =>
  toPositions(
    {
      withOrderbook: p.instrument.orderbook ? [p] : [],
      withoutOrderbook: p.instrument.orderbook ? [] : [p],
      cashPositions: [],
      withCreditAccount: false,
    } as unknown as PositionListResponse,
    login,
  )[0];

describe("avanza broker", () => {
  describe("toAccount", () => {
    test("gets a login-scoped id, its tax wrapper and cash as value minus holdings", () => {
      const raw = {
        info: { ...account, discretionaryPortfolio: false },
        totalValue: { totalValue: amount(1500.1), positionValue: amount(1200.3) },
        buyingPower: { total: amount(400) },
      } as unknown as TotalValuesAccount;
      const a = toAccount(raw, login);
      expect(a).toMatchObject({
        id: "avanza:9/1",
        loginId: login,
        number: "1",
        name: "ISK",
        kind: "isk",
      });
      expect(a.value.amount.toString()).toBe("1500.1");
      expect(a.cash.amount.toString()).toBe("299.8");
      expect(a.buyingPower?.currency).toBe("SEK");
    });
  });

  describe("accountKind", () => {
    test("maps account type codes to tax wrappers", () => {
      expect(accountKind("KAPITALFORSAKRING_BARN")).toBe("kf");
      expect(accountKind("AKTIEFONDKONTO")).toBe("af");
      expect(accountKind("TJANSTEPENSION")).toBe("tjp");
      expect(accountKind("PENSIONSFORSAKRING")).toBe("pension");
      expect(accountKind("SOMETHING_NEW")).toBe("other");
    });
  });

  describe("toPositions", () => {
    test("a listed position is keyed by ISIN and keeps its orderbook as the listing", () => {
      const p = mapOne(
        position(
          "apple",
          "US0378331005",
          { id: "5", flagCode: "US", quote: { latest: amount(9.5, "USD") } },
          {
            acquiredValue: amount(800),
            averageAcquiredPriceInstrumentCurrency: amount(7.5, "USD"),
            lastTradingDayPerformance: { absolute: amount(20) },
          },
        ),
      );
      expect(p).toMatchObject({
        accountId: "avanza:9/1",
        instrument: "isin:US0378331005",
        isin: "US0378331005",
        kind: "stock",
        listing: { country: "US", currency: "USD", brokerIds: { avanza: "5" } },
      });
      expect(p.cost?.amount.toNumber()).toBe(800);
      expect(p.today?.amount.toNumber()).toBe(20);
      expect(p.averagePrice).toMatchObject({ currency: "USD" });
      expect(p.lastPrice?.amount.toNumber()).toBe(9.5);
    });

    test("without an orderbook or ISIN it stays local to Avanza, with no listing", () => {
      const p = mapOne(position("unlisted", null, null));
      expect(p).toMatchObject({ instrument: "avanza:instrument:i-unlisted", listing: undefined });
    });

    test("a cost of 0 means unknown (transferred in), not free", () => {
      expect(
        mapOne(position("gift", null, null, { acquiredValue: amount(0) })).cost,
      ).toBeUndefined();
    });
  });
});

describe("toInstrumentInfo", () => {
  const base = {
    kind: "listed",
    orderbookId: "5247",
    type: "STOCK",
    name: "Saab B",
    shortName: "SAAB B",
    isin: "SE0021921269",
    currency: "SEK",
    countryCode: "SE",
    marketPlaceName: "Stockholmsbörsen",
  } satisfies Instrument;

  test("a listed stock keys on its ISIN and keeps Avanza's orderbook as the listing", () => {
    const info = toInstrumentInfo({ ...base, closingPrices: { oneYear: 400, oneWeek: "n/a" } });
    expect(info).toMatchObject({
      id: "isin:SE0021921269",
      kind: "stock",
      listing: { currency: "SEK", marketName: "Stockholmsbörsen", brokerIds: { avanza: "5247" } },
      closes: { "1y": 400 },
    });
  });

  test("a fund's developments become closes behind its NAV", () => {
    const fund = {
      nav: 200,
      navDate: "2026-11-27T00:00:00",
      developmentOneDay: 1,
      developmentOneYear: 25,
    };
    const info = toInstrumentInfo({
      ...base,
      kind: "fund",
      type: "FUND",
      fund,
    } as unknown as Instrument);
    expect(info.kind).toBe("fund");
    expect(info.closes["1y"]).toBe(160);
    expect(info.price).toEqual({ value: 200, changeRatio: 0.01, date: "2026-11-27" });
  });
});
