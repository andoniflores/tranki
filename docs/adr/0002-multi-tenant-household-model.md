# 0002: Multi-Tenant Household Domain and Ledger Semantics

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Tranki starts with one household (two partners) and early friends, with a clear path to becoming a public, monetizable SaaS product. Retrofitting multi-tenancy, internal transfer deduplication, or Chilean installment (*cuotas*) semantics after initial tables are built causes data migrations and accounting bugs.

## Decision

1. **Tenant isolation via `Household` from day 1:** Every core domain table (`accounts`, `statements`, `transactions`, `categories`, `categorization_rules`, `commitments`, `savings_goals`, `reallocation_scenarios`) carries a non-null `household_id` scoped at the repository/query boundary (and enforced with DB-level isolation as we scale).
2. **Auth mapped at the boundary:** Use **Better Auth** with its organization capability mapped to `Household` and `Member` roles (`owner`, `member`) via an internal adapter, keeping vendor auth concepts out of domain models.
3. **First-class `InternalTransfer` matching:** Movements between `Account`s in the same `Household` (such as paying a Tarjeta CMR bill from a Cuenta Corriente) are linked as `InternalTransfer` pairs and excluded from Household income/expense totals.
4. **First-class `InstallmentPlan` (*cuotas*):** Credit card purchases in installments are modeled with `currentInstallment / totalInstallments` so upcoming fixed obligations appear in cashflow forecasts.
5. **Entitlements seam:** Gate future paid capabilities behind a `Household` `Entitlement` check (`free`, `pro`) from the start so billing (Stripe / Chilean payment gateways) plugs in without rewriting feature code.

## Consequences

- **Positive:** Friends and public users can onboard into isolated Households immediately with zero risk of cross-household data leakage.
- **Positive:** Accurate household cashflow totals (no credit-card-payment double counting).
- **Negative:** Slightly more upfront schema and query discipline (`household_id` required in all data accessors).
