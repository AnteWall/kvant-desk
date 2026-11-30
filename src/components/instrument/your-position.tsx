import type { ReactNode } from "react";

import { Change } from "@/components/common/change";
import { SignedAmount } from "@/components/common/signed-amount";
import { Section } from "@/components/instrument/dossier/section";
import type { HeldPosition } from "@/components/instrument/use-position";
import type { Money } from "@/lib/broker/model/money";
import { formatInteger, formatPrice, formatShare } from "@/lib/format";
import { m } from "@/lib/i18n";

const t = m.instrument.position;
const amount = (v: Money) => v.amount.toNumber();
const fact = (label: string, value: ReactNode) => (
  <div key={label} className="min-w-0">
    <dt className="text-muted-foreground text-xs">{label}</dt>
    <dd className="num text-base font-medium">{value}</dd>
  </div>
);
const gainOf = (value: Money, cost: Money | undefined) =>
  cost && cost.amount.gt(0)
    ? { amount: amount(value) - amount(cost), ratio: amount(value) / amount(cost) - 1 }
    : undefined;

/** What you own of the instrument, merged over every account and login, then per account. */
export function YourPosition({ position }: { position: HeldPosition }) {
  const gain = gainOf(position.value, position.cost);
  const share =
    position.portfolio && position.portfolio.amount.gt(0)
      ? amount(position.value) / amount(position.portfolio)
      : undefined;
  return (
    <Section title={t.title} aside={t.accounts(position.rows.length)}>
      <p className="num sensitive text-3xl font-semibold tracking-tight">
        {formatInteger(amount(position.value))}{" "}
        <span className="text-muted-foreground text-base">{position.value.currency}</span>
      </p>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
        {fact(t.units, formatInteger(position.volume.toNumber()))}
        {gain &&
          fact(
            t.gain,
            <>
              <SignedAmount value={gain.amount} className="sensitive" />{" "}
              <Change ratio={gain.ratio} className="text-xs" />
            </>,
          )}
        {position.today &&
          fact(t.today, <SignedAmount value={amount(position.today)} className="sensitive" />)}
        {share != null && fact(t.share, formatShare(share))}
      </dl>
      {position.rows.length > 1 && (
        <ul className="flex flex-col border-t pt-2">
          {position.rows.map(({ position: p, account }) => {
            const g = gainOf(p.value, p.cost);
            return (
              <li key={p.id} className="h-row flex items-center gap-3">
                <span className="min-w-0 flex-1 truncate">{account?.name ?? p.accountId}</span>
                <span className="num text-muted-foreground">
                  {formatInteger(p.volume.toNumber())}
                  {p.averagePrice && ` × ${formatPrice(amount(p.averagePrice))}`}
                </span>
                <span className="num sensitive w-24 text-right font-medium">
                  {formatInteger(amount(p.value))}
                </span>
                <span className="w-16 text-right">{g && <Change ratio={g.ratio} />}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
