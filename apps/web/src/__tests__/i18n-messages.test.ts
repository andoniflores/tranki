import { describe, expect, it } from "vitest";
import enMessages from "../../messages/en.json";
import esMessages from "../../messages/es.json";

function collectKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...collectKeys(value as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe("i18n message catalogs (ADR-0006)", () => {
  it("keeps en.json and es.json key sets identical", () => {
    expect(collectKeys(esMessages)).toEqual(collectKeys(enMessages));
  });
});
