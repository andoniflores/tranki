# Tranki Domain Glossary

Canonical vocabulary for the Tranki codebase, issues, and ADRs. Use these exact terms across database schemas, TypeScript types, API contracts, and UI copy.

## Tenancy & People

- **Household**: The top-level tenant boundary representing a shared financial unit (e.g., a couple, an individual, or a family). Every financial record belongs to exactly one Household. *Avoid: "Family", "Team", "Workspace", or "Organization" in domain code (map Better Auth's organization concept to Household at the auth boundary).*
- **Member**: An authenticated user belonging to a Household with an assigned role (`owner` or `member`) and preferred UI `locale` (`es` or `en`).
- **Entitlement**: Feature limits and capabilities granted to a Household based on its subscription tier (e.g., `free`, `pro`).

## Banking & Ingestion

- **Account**: A financial account tracked within a Household (e.g., Banco Falabella Cuenta Corriente, Tarjeta CMR, Cuenta Vista). Can be scoped as `shared` or attributed to a specific `Member`.
- **StatementSource**: A pluggable ingestion adapter for a specific bank, product, and format (e.g., `banco-falabella-cc-pdf`, `banco-falabella-cmr-pdf`, `banco-falabella-email`).
- **Statement**: A single imported bank statement (*cartola*) or credit card billing period (*estado de cuenta*) with period dates, `openingBalance`, `closingBalance`, and verification status.
- **Reconciliation**: The mandatory deterministic verification run on every imported Statement checking that `openingBalance + credits - debits === closingBalance` to the exact minor currency unit.

## Ledger & Semantics

- **Transaction**: An immutable normalized financial movement parsed from a Statement or verified notification. Amounts are stored as **integers in minor currency units** (for `CLP`, 1 peso = 1 integer unit; never floating-point).
- **InternalTransfer**: A matched pair of Transactions moving money between two Accounts within the same Household (e.g., paying a Tarjeta CMR bill from a Cuenta Corriente). Excluded from Household income and expense totals to prevent double-counting.
- **InstallmentPlan**: A credit card purchase split across multiple monthly billing cycles (*cuotas*, e.g., `03/12`), tracked separately so future committed obligations can be forecast accurately.

## Categorization & Intelligence

- **Category**: A normalized classification for Transactions identified by a stable key (e.g., `groceries`, `housing`, `transport`, `delivery`, `subscriptions`, `income`) and rendered in the Member's locale (e.g., `Supermercado` / `Groceries`).
- **CategorizationRule**: A deterministic pattern matcher (merchant name, RUT, or description regex) that assigns a Category without calling an LLM. Can live in the shared Chilean merchant catalog or as a Household-specific override.
- **MerchantAlias**: A canonical merchant identity derived from noisy bank descriptions (e.g., mapping `JUMBO COSTANERA 042` -> `Jumbo`).

## Planning & Savings

- **Commitment**: A recurring fixed or semi-fixed obligation (rent/mortgage, utilities, subscriptions, active InstallmentPlans) that reduces free monthly cashflow.
- **SavingsGoal**: A Household target with a goal amount, optional target date, and current allocated progress.
- **ReallocationScenario**: A deterministic "what-if" spending simulation adjusting Category budgets or cancelling Commitments to project monthly surplus and SavingsGoal completion dates.
