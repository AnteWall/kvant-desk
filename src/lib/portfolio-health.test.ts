import { describe, expect, test } from "vitest";

import { healthChecks } from "./portfolio-health";

const many = (n: number, value = 100) =>
  Array.from({ length: n }, (_, i) => ({ name: `h${i}`, value }));

describe("healthChecks", () => {
  test("a spread portfolio with little cash and low fees is all ok", () => {
    const checks = healthChecks({ holdings: many(12), cash: 50, fundFees: 2 });
    expect(checks.map((c) => [c.kind, c.status])).toEqual([
      ["concentration", "ok"],
      ["spread", "ok"],
      ["cash", "ok"],
      ["fees", "ok"],
    ]);
  });

  test("one big holding, few holdings, idle cash and dear funds are flagged", () => {
    const nvidia = { name: "NVIDIA", value: 600, kind: "stock" };
    const checks = healthChecks({
      // Real holdings carry more fields, `kind` among them.
      holdings: [nvidia, ...many(2)],
      cash: 200,
      fundFees: 15,
    });
    // 1 000 in all: NVIDIA 60 %, cash 20 %, fees 1,5 % a year.
    expect(checks).toEqual([
      { kind: "concentration", status: "warn", name: "NVIDIA", share: 0.6 },
      { kind: "spread", status: "warn", count: 3 },
      { kind: "cash", status: "note", share: 0.2 },
      { kind: "fees", status: "warn", amount: 15, share: 0.015 },
    ]);
  });

  test("nothing to check without money, and no fee row without fee data", () => {
    expect(healthChecks({ holdings: [], cash: 0 })).toEqual([]);
    expect(healthChecks({ holdings: many(10), cash: 0 }).map((c) => c.kind)).not.toContain("fees");
  });
});
