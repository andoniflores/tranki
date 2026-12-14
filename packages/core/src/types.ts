export type Locale = "es" | "en";

export type CurrencyCode = "CLP" | "USD";

export type MemberRole = "owner" | "member";

export type EntitlementTier = "free" | "pro";

export type AccountKind = "checking" | "sight" | "credit_card";

export type TransactionDirection = "debit" | "credit";

export type StatementSourceId =
  | "banco-falabella-cc-text"
  | "banco-falabella-cmr-text";

export interface Household {
  id: string;
  name: string;
  tier: EntitlementTier;
}

export interface Member {
  id: string;
  householdId: string;
  email: string;
  displayName: string;
  role: MemberRole;
  locale: Locale;
}

export interface HouseholdInvitation {
  id: string;
  householdId: string;
  invitedByMemberId: string;
  invitedEmail: string;
  token: string;
  expiresAt: string;
  acceptedAt: string | null;
}

export interface MemberContext {
  member: Member;
  household: Household;
  householdMembers: Member[];
}

export interface Account {
  id: string;
  householdId: string;
  ownerMemberId: string | null;
  bankCode: "banco-falabella";
  kind: AccountKind;
  name: string;
  currency: CurrencyCode;
}

export interface InstallmentInfo {
  currentInstallment: number;
  totalInstallments: number;
}

export interface ParsedTransaction {
  occurredOn: string; // ISO YYYY-MM-DD
  rawDescription: string;
  normalizedMerchant: string;
  direction: TransactionDirection;
  /** Positive integer in minor units (CLP = 1 peso). */
  amount: number;
  currency: CurrencyCode;
  installment?: InstallmentInfo;
  externalReference?: string;
}

export interface ParsedStatement {
  sourceId: StatementSourceId;
  periodStart: string;
  periodEnd: string;
  currency: CurrencyCode;
  /** Signed integer in minor units. */
  openingBalance: number;
  /** Signed integer in minor units. */
  closingBalance: number;
  transactions: ParsedTransaction[];
}

export interface ReconciliationResult {
  reconciled: boolean;
  openingBalance: number;
  closingBalance: number;
  expectedClosingBalance: number;
  totalCredits: number;
  totalDebits: number;
  /** Non-zero when expectedClosingBalance !== closingBalance. */
  delta: number;
}

export interface CategorySummary {
  key: string;
  totalAmount: number;
}
