import type { PositionListResponse, StockQuote, TotalValuesAccount } from "@kvant-dev/avanza";
import Big from "big.js";

import { InstrumentType } from "@/lib/avanza/codes";
import type { Instrument } from "@/lib/avanza/instrument";

import { accountId, AccountKind, type Account, type Position } from "../model/account";
import {
  InstrumentKind,
  parseISIN,
  ReturnPeriod,
  type InstrumentInfo,
  type Quote,
} from "../model/instrument";
import { Broker, type LoginId } from "../model/login";
import { money } from "../model/money";
import { instrumentId } from "../registry";

// Avanza reports every account balance and position value in SEK.
const SEK = "SEK";

const kinds: Record<string, InstrumentKind> = {
  [InstrumentType.Stock]: InstrumentKind.Stock,
  [InstrumentType.Fund]: InstrumentKind.Fund,
  [InstrumentType.Etf]: InstrumentKind.ETF,
  [InstrumentType.Certificate]: InstrumentKind.Certificate,
  [InstrumentType.Warrant]: InstrumentKind.Warrant,
  [InstrumentType.Option]: InstrumentKind.Option,
  [InstrumentType.FutureForward]: InstrumentKind.Future,
  [InstrumentType.Bond]: InstrumentKind.Bond,
};

/** The kind an Avanza type code names. */
export const kindOf = (type: string | undefined) =>
  (type && kinds[type.toUpperCase()]) || InstrumentKind.Other;

/** Avanza's instrument type code for a kind, for its market data calls. */
export const avanzaType = (kind: InstrumentKind) =>
  Object.keys(kinds).find((type) => kinds[type] === kind);

/** Avanza's account type code → tax wrapper. Prefixes, since Avanza has variants (`…_BARN`). */
export function accountKind(type: string): AccountKind {
  if (type.startsWith("INVESTERINGSSPARKONTO")) return AccountKind.Isk;
  if (type.startsWith("KAPITALFORSAKRING")) return AccountKind.Kf;
  if (type.startsWith("AKTIEFONDKONTO")) return AccountKind.Af;
  if (type.startsWith("TJANSTEPENSION")) return AccountKind.Tjp;
  if (/PENSION/.test(type)) return AccountKind.Pension;
  if (type.startsWith("SPARKONTO")) return AccountKind.Savings;
  return AccountKind.Other;
}

export function toAccount(a: TotalValuesAccount, login: LoginId): Account {
  const value = new Big(a.totalValue.totalValue.value);
  return {
    id: accountId(login, a.info.id),
    loginId: login,
    broker: Broker.Avanza,
    number: a.info.id,
    name: a.info.name,
    kind: accountKind(a.info.type),
    value: money(value, SEK),
    cash: money(value.minus(a.totalValue.positionValue.value), SEK),
    buyingPower: money(a.buyingPower.total.value, SEK),
  };
}

type AvanzaPosition = PositionListResponse["withOrderbook"][number];

/** Amount in `currency`; undefined when Avanza sends none, or 0 where 0 means unknown. */
const amount = (v: { value: number } | null | undefined, currency: string, zeroIsUnknown = false) =>
  v == null || (zeroIsUnknown && v.value === 0) ? undefined : money(v.value, currency);

export function toPosition(p: AvanzaPosition, login: LoginId): Position {
  const { instrument } = p;
  const ob = instrument.orderbook;
  const isin = parseISIN(instrument.isin);
  // Positions without an orderbook (unlisted funds, some certificates) have no quote id; their
  // instrument id is the next best Avanza id.
  const avanzaId = ob?.id ?? `instrument:${instrument.id ?? instrument.name}`;
  return {
    id: p.id,
    accountId: accountId(login, p.account.id),
    instrument: instrumentId({ isin, brokerIds: { avanza: avanzaId } }),
    isin,
    name: instrument.name,
    kind: kinds[instrument.type] ?? InstrumentKind.Other,
    listing: ob
      ? {
          country: ob.flagCode ?? undefined,
          currency: instrument.currency,
          brokerIds: { avanza: ob.id },
        }
      : undefined,
    volume: new Big(p.volume.value),
    value: money(p.value.value, SEK),
    // Transferred-in positions come with a cost of 0, which isn't a real cost.
    cost: amount(p.acquiredValue, SEK, true),
    today: amount(p.lastTradingDayPerformance?.absolute, SEK),
    averagePrice: amount(p.averageAcquiredPriceInstrumentCurrency, instrument.currency),
    lastPrice: amount(ob?.quote?.latest, instrument.currency, true),
  };
}

export const toPositions = (raw: PositionListResponse, login: LoginId): Position[] =>
  [...raw.withOrderbook, ...raw.withoutOrderbook].map((p) => toPosition(p, login));

// Avanza's closing-price keys.
const closeKeys: Record<string, ReturnPeriod> = {
  oneWeek: ReturnPeriod.OneWeek,
  oneMonth: ReturnPeriod.OneMonth,
  threeMonths: ReturnPeriod.ThreeMonths,
  startOfYear: ReturnPeriod.ThisYear,
  oneYear: ReturnPeriod.OneYear,
  threeYears: ReturnPeriod.ThreeYears,
  fiveYears: ReturnPeriod.FiveYears,
  tenYears: ReturnPeriod.TenYears,
};

export function toInstrumentInfo(i: Instrument): InstrumentInfo {
  const isin = parseISIN(i.isin);
  const closes: InstrumentInfo["closes"] = {};
  for (const [key, value] of Object.entries(i.closingPrices ?? {})) {
    const period = closeKeys[key];
    if (period && typeof value === "number" && value > 0) closes[period] = value;
  }
  // Funds report development since each period's start (percent units) instead of closes.
  const fund = i.fund;
  if (fund) {
    const developments: [ReturnPeriod, number | null][] = [
      [ReturnPeriod.OneMonth, fund.developmentOneMonth],
      [ReturnPeriod.ThreeMonths, fund.developmentThreeMonths],
      [ReturnPeriod.ThisYear, fund.developmentThisYear],
      [ReturnPeriod.OneYear, fund.developmentOneYear],
      [ReturnPeriod.ThreeYears, fund.developmentThreeYears],
      [ReturnPeriod.FiveYears, fund.developmentFiveYears],
    ];
    for (const [period, development] of developments)
      if (development != null && development > -100)
        closes[period] = fund.nav / (1 + development / 100);
  }
  return {
    id: instrumentId({ isin, brokerIds: { avanza: i.orderbookId } }),
    isin,
    name: i.name,
    shortName: i.shortName || i.name,
    kind: kindOf(i.type),
    listing: {
      country: i.countryCode,
      currency: i.currency,
      marketName: i.marketPlaceName,
      brokerIds: { avanza: i.orderbookId },
    },
    closes,
    // Fund guide values are percent units.
    price: fund && {
      value: fund.nav,
      changeRatio: fund.developmentOneDay == null ? undefined : fund.developmentOneDay / 100,
      date: fund.navDate.slice(0, 10),
    },
  };
}

const num = (v: number | null) => v ?? undefined;

export const toQuote = (q: StockQuote): Quote => ({
  last: num(q.last),
  // Avanza sends percent units.
  changeRatio: q.changePercent == null ? undefined : q.changePercent / 100,
  high: num(q.highest),
  low: num(q.lowest),
  vwap: num(q.volumeWeightedAveragePrice),
  volume: num(q.totalVolumeTraded),
  turnover: num(q.totalValueTraded),
  realTime: q.isRealTime,
});
