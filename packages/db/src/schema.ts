import {
  bigint,
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "./auth-schema";

export * from "./auth-schema";

export const localeEnum = pgEnum("locale", ["es", "en"]);
export const memberRoleEnum = pgEnum("member_role", ["owner", "member"]);
export const entitlementTierEnum = pgEnum("entitlement_tier", ["free", "pro"]);
export const accountKindEnum = pgEnum("account_kind", [
  "checking",
  "sight",
  "credit_card",
]);
export const currencyEnum = pgEnum("currency_code", ["CLP", "USD"]);
export const txDirectionEnum = pgEnum("transaction_direction", [
  "debit",
  "credit",
]);

export const households = pgTable("households", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  tier: entitlementTierEnum("tier").notNull().default("free"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const members = pgTable(
  "members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authUserId: text("auth_user_id")
      .notNull()
      .unique()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    email: text("email").notNull().unique(),
    displayName: text("display_name").notNull(),
    role: memberRoleEnum("role").notNull().default("member"),
    locale: localeEnum("locale").notNull().default("es"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("members_household_idx").on(t.householdId)],
);

export const householdInvitations = pgTable(
  "household_invitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    invitedByMemberId: uuid("invited_by_member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    invitedEmail: text("invited_email").notNull(),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("household_invitations_household_idx").on(t.householdId),
    index("household_invitations_email_idx").on(t.invitedEmail),
  ],
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    ownerMemberId: uuid("owner_member_id").references(() => members.id, {
      onDelete: "set null",
    }),
    bankCode: text("bank_code").notNull(),
    kind: accountKindEnum("kind").notNull(),
    name: text("name").notNull(),
    currency: currencyEnum("currency").notNull().default("CLP"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("accounts_household_idx").on(t.householdId)],
);

export const statements = pgTable(
  "statements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    sourceId: text("source_id").notNull(),
    periodStart: date("period_start").notNull(),
    periodEnd: date("period_end").notNull(),
    openingBalance: bigint("opening_balance", { mode: "number" }).notNull(),
    closingBalance: bigint("closing_balance", { mode: "number" }).notNull(),
    reconciled: boolean("reconciled").notNull().default(false),
    objectStorageKey: text("object_storage_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("statements_household_account_idx").on(t.householdId, t.accountId)],
);

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    accountId: uuid("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    statementId: uuid("statement_id").references(() => statements.id, {
      onDelete: "set null",
    }),
    occurredOn: date("occurred_on").notNull(),
    rawDescription: text("raw_description").notNull(),
    normalizedMerchant: text("normalized_merchant").notNull(),
    direction: txDirectionEnum("direction").notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(),
    currency: currencyEnum("currency").notNull().default("CLP"),
    categoryKey: text("category_key"),
    internalTransferPairId: uuid("internal_transfer_pair_id"),
    installmentCurrent: integer("installment_current"),
    installmentTotal: integer("installment_total"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("transactions_household_date_idx").on(t.householdId, t.occurredOn),
    index("transactions_household_category_idx").on(t.householdId, t.categoryKey),
  ],
);

export const categorizationRules = pgTable(
  "categorization_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    householdId: uuid("household_id").references(() => households.id, {
      onDelete: "cascade",
    }),
    pattern: text("pattern").notNull(),
    categoryKey: text("category_key").notNull(),
    priority: integer("priority").notNull().default(100),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("rules_household_idx").on(t.householdId)],
);

export const savingsGoals = pgTable(
  "savings_goals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    targetAmount: bigint("target_amount", { mode: "number" }).notNull(),
    currentAmount: bigint("current_amount", { mode: "number" }).notNull().default(0),
    targetDate: date("target_date"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("savings_goals_household_idx").on(t.householdId)],
);
