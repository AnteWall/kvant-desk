import { Change } from "@/components/common/change";
import { ReturnPeriod, periodReturns, type InstrumentInfo } from "@/lib/broker/model/instrument";
import { m } from "@/lib/i18n";

const p = m.instrument.periods;
const labels: Record<ReturnPeriod, string> = {
  [ReturnPeriod.OneWeek]: p.w1,
  [ReturnPeriod.OneMonth]: p.m1,
  [ReturnPeriod.ThreeMonths]: p.m3,
  [ReturnPeriod.ThisYear]: p.ytd,
  [ReturnPeriod.OneYear]: p.y1,
  [ReturnPeriod.ThreeYears]: p.y3,
  [ReturnPeriod.FiveYears]: p.y5,
  [ReturnPeriod.TenYears]: p.y10,
};

/** Return over each period up to the price now, so the trend reads without switching ranges. */
export function ReturnsStrip({ last, closes }: { last: number; closes: InstrumentInfo["closes"] }) {
  const returns = periodReturns(last, closes);
  if (returns.length === 0) return null;
  return (
    <dl className="flex flex-wrap gap-x-8 gap-y-2">
      {returns.map((r) => (
        <div key={r.period}>
          <dt className="text-muted-foreground num text-xs">{labels[r.period]}</dt>
          <dd className="font-medium">
            <Change ratio={r.ratio} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
