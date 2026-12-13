import { describe, expect, it, vi } from "vitest";
import { classifyMerchants } from "../classify";

describe("classifyMerchants", () => {
  it("prioritizes household rules, then Chilean catalog, and deduplicates AI fallback", async () => {
    const classifyUnknownMerchants = vi.fn(async (merchants: string[]) => {
      const out: Record<string, string> = {};
      for (const m of merchants) {
        out[m] = "other";
      }
      return out;
    });

    const matches = await classifyMerchants({
      merchants: [
        "JUMBO BILBAO",
        "CAFE LOCAL",
        "CAFE LOCAL",
        "COPEC VITACURA",
      ],
      householdRules: [{ pattern: "JUMBO", categoryKey: "household_groceries" }],
      availableCategoryKeys: ["groceries", "transport", "other"],
      classifier: { classifyUnknownMerchants },
    });

    expect(classifyUnknownMerchants).toHaveBeenCalledTimes(1);
    expect(classifyUnknownMerchants).toHaveBeenCalledWith(
      ["CAFE LOCAL"],
      ["groceries", "transport", "other"],
    );
    expect(matches).toEqual([
      {
        normalizedMerchant: "JUMBO BILBAO",
        categoryKey: "household_groceries",
        source: "household_rule",
      },
      {
        normalizedMerchant: "CAFE LOCAL",
        categoryKey: "other",
        source: "ai_fallback",
      },
      {
        normalizedMerchant: "CAFE LOCAL",
        categoryKey: "other",
        source: "ai_fallback",
      },
      {
        normalizedMerchant: "COPEC VITACURA",
        categoryKey: "transport",
        source: "chilean_catalog",
      },
    ]);
  });
});
