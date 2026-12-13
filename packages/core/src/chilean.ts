import type { Locale } from "./types";

/**
 * Parses a Chilean CLP amount string into an integer peso value.
 * Supports formats like "$ 12.990", "-1.250.000", "(45.000)", and "12.990,00".
 */
export function parseClpAmount(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    throw new Error("Empty CLP amount");
  }

  const isParenthesizedNegative = trimmed.startsWith("(") && trimmed.endsWith(")");
  const stripped = trimmed
    .replace(/^\(/, "")
    .replace(/\)$/, "")
    .replace(/\$/g, "")
    .replace(/\s+/g, "");

  const isNegative = isParenthesizedNegative || stripped.startsWith("-");
  const unsigned = stripped.replace(/^[+-]/, "");

  // Reject decimal cents for CLP unless explicitly ",00"
  const commaParts = unsigned.split(",");
  if (commaParts.length > 2) {
    throw new Error(`Invalid CLP amount: "${raw}"`);
  }
  const integerPartRaw = commaParts[0] ?? "";
  const decimalPartRaw = commaParts[1];
  if (decimalPartRaw !== undefined && !/^0+$/.test(decimalPartRaw)) {
    throw new Error(`Non-zero fractional pesos not supported for CLP: "${raw}"`);
  }

  if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(integerPartRaw)) {
    throw new Error(`Invalid CLP integer format: "${raw}"`);
  }

  const digits = integerPartRaw.replace(/\./g, "");
  const value = Number.parseInt(digits, 10);
  if (!Number.isSafeInteger(value)) {
    throw new Error(`CLP amount out of safe integer range: "${raw}"`);
  }

  if (value === 0) {
    return 0;
  }
  return isNegative ? -value : value;
}

/**
 * Parses a Chilean date string (DD/MM/YYYY or DD-MM-YYYY) into ISO YYYY-MM-DD.
 */
export function parseChileanDate(raw: string): string {
  const match = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(raw.trim());
  if (!match) {
    throw new Error(`Invalid Chilean date format: "${raw}"`);
  }

  const day = Number.parseInt(match[1]!, 10);
  const month = Number.parseInt(match[2]!, 10);
  const year = Number.parseInt(match[3]!, 10);

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new Error(`Non-existent calendar date: "${raw}"`);
  }

  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

/**
 * Formats an integer CLP amount according to the Member's UI locale.
 */
export function formatClp(amount: number, locale: Locale): string {
  if (!Number.isInteger(amount)) {
    throw new Error(`CLP amount must be an integer, received ${amount}`);
  }
  const intlLocale = locale === "es" ? "es-CL" : "en-US";
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(amount);
}
