import { describe, expect, it } from "vitest";
import { parseChileanDate, parseClpAmount } from "../chilean";
import { reconcileStatement } from "../reconcile";
import {
  acceptHouseholdInviteInputSchema,
  createHouseholdInputSchema,
  createHouseholdInviteInputSchema,
  updateMemberLocaleInputSchema,
} from "../schemas";

describe("parseClpAmount", () => {
  it("parses formatted CLP positive and negative values into integers", () => {
    expect(parseClpAmount("$ 12.990")).toBe(12990);
    expect(parseClpAmount("-1.250.000")).toBe(-1250000);
    expect(parseClpAmount("(45.000)")).toBe(-45000);
    expect(parseClpAmount("12.990,00")).toBe(12990);
    expect(parseClpAmount("$ 0")).toBe(0);
  });

  it("rejects non-zero decimals and malformed strings", () => {
    expect(() => parseClpAmount("12.990,50")).toThrow();
    expect(() => parseClpAmount("")).toThrow();
    expect(() => parseClpAmount("abc")).toThrow();
  });
});

describe("parseChileanDate", () => {
  it("normalizes DD/MM/YYYY and DD-MM-YYYY into ISO dates", () => {
    expect(parseChileanDate("05/12/2026")).toBe("2026-12-05");
    expect(parseChileanDate("28-02-2026")).toBe("2026-02-28");
  });

  it("rejects invalid calendar dates", () => {
    expect(() => parseChileanDate("31/02/2026")).toThrow();
  });
});

describe("reconcileStatement", () => {
  it("passes when opening + credits - debits equals closing", () => {
    const result = reconcileStatement({
      openingBalance: 500_000,
      closingBalance: 930_000,
      transactions: [
        {
          occurredOn: "2026-11-01",
          rawDescription: "ABONO SUELDO",
          normalizedMerchant: "ABONO SUELDO",
          direction: "credit",
          amount: 500_000,
          currency: "CLP",
        },
        {
          occurredOn: "2026-11-03",
          rawDescription: "JUMBO BILBAO",
          normalizedMerchant: "JUMBO BILBAO",
          direction: "debit",
          amount: 70_000,
          currency: "CLP",
        },
      ],
    });

    expect(result.reconciled).toBe(true);
    expect(result.delta).toBe(0);
    expect(result.expectedClosingBalance).toBe(930_000);
  });

  it("flags exact peso delta when statement does not reconcile", () => {
    const result = reconcileStatement({
      openingBalance: 100_000,
      closingBalance: 80_000,
      transactions: [
        {
          occurredOn: "2026-11-03",
          rawDescription: "COPEC",
          normalizedMerchant: "COPEC",
          direction: "debit",
          amount: 25_000,
          currency: "CLP",
        },
      ],
    });

    expect(result.reconciled).toBe(false);
    expect(result.expectedClosingBalance).toBe(75_000);
    expect(result.delta).toBe(5_000);
  });
});

describe("household & member schemas", () => {
  it("trims household creation inputs and defaults locale to es", () => {
    const parsed = createHouseholdInputSchema.parse({
      householdName: "  Casa Flores  ",
      displayName: "  Andoni ",
    });

    expect(parsed).toEqual({
      householdName: "Casa Flores",
      displayName: "Andoni",
      locale: "es",
    });
  });

  it("normalizes invitation email to lowercase and rejects invalid emails", () => {
    expect(
      createHouseholdInviteInputSchema.parse({ email: "  Partner@Example.CL " }),
    ).toEqual({ email: "partner@example.cl" });

    expect(() =>
      createHouseholdInviteInputSchema.parse({ email: "not-an-email" }),
    ).toThrow();
  });

  it("validates invite acceptance token length and member locale updates", () => {
    expect(
      acceptHouseholdInviteInputSchema.parse({
        token: "1234567890abcdef",
        displayName: "Camila",
        locale: "en",
      }),
    ).toEqual({
      token: "1234567890abcdef",
      displayName: "Camila",
      locale: "en",
    });

    expect(() =>
      acceptHouseholdInviteInputSchema.parse({
        token: "short",
        displayName: "Camila",
      }),
    ).toThrow();

    expect(updateMemberLocaleInputSchema.parse({ locale: "en" })).toEqual({
      locale: "en",
    });
    expect(() =>
      updateMemberLocaleInputSchema.parse({ locale: "pt" }),
    ).toThrow();
  });
});
