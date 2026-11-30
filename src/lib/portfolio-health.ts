// A few plain checks on how the money is spread, for people who don't want to read a table.
// Observations, not advice: each says what it sees and how much it matters.

export type CheckStatus = "ok" | "note" | "warn";

export type Check =
  | { kind: "concentration"; status: CheckStatus; name: string; share: number }
  | { kind: "spread"; status: CheckStatus; count: number }
  | { kind: "cash"; status: CheckStatus; share: number }
  | { kind: "fees"; status: CheckStatus; amount: number; share: number };

const level = (value: number, note: number, warn: number): CheckStatus =>
  value >= warn ? "warn" : value >= note ? "note" : "ok";

/**
 * Concentration (the biggest holding's share), spread (how many holdings), idle cash and, when
 * known, yearly fund fees in SEK. Shares are of everything: holdings plus cash.
 */
export function healthChecks({
  holdings,
  cash,
  fundFees,
}: {
  holdings: readonly { name: string; value: number }[];
  cash: number;
  fundFees?: number;
}): Check[] {
  const total = holdings.reduce((s, h) => s + h.value, 0) + cash;
  if (total <= 0) return [];
  const biggest = holdings.reduce<{ name: string; value: number } | undefined>(
    (top, h) => (!top || h.value > top.value ? h : top),
    undefined,
  );
  const checks: Check[] = [];
  if (biggest) {
    const share = biggest.value / total;
    // Only the name: holdings carry their own `kind`, which must not replace the check's.
    checks.push({
      kind: "concentration",
      status: level(share, 0.1, 0.2),
      name: biggest.name,
      share,
    });
  }
  const count = holdings.length;
  checks.push({ kind: "spread", status: count < 5 ? "warn" : count < 10 ? "note" : "ok", count });
  checks.push({ kind: "cash", status: level(cash / total, 0.1, 0.25), share: cash / total });
  if (fundFees != null)
    checks.push({
      kind: "fees",
      status: level(fundFees / total, 0.005, 0.01),
      amount: fundFees,
      share: fundFees / total,
    });
  return checks;
}
