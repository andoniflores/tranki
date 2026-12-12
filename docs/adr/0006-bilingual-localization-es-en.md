# 0006: Bilingual Support (Spanish and English)

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Tranki serves households in Chile first (starting with Banco Falabella statements written in Spanish using Chilean number/date conventions) while needing to support both **Spanish (`es`)** and **English (`en`)** seamlessly — including households where one `Member` prefers English and another prefers Spanish, and future international expansion.

Mixing display strings with database identifiers or bank-statement parsing creates brittle coupling when translating the UI or adding new languages.

## Decision

1. **Per-`Member` locale (`es` | `en`):** Each `Member` stores a preferred `locale` (defaulting from browser/app preference) so two partners in the same `Household` can view the exact same data in different languages.
2. **Type-safe UI i18n with `next-intl`:** `apps/web` uses `next-intl` with complete `es` and `en` message catalogs (and `Intl.NumberFormat` / `Intl.DateTimeFormat` respecting currency `CLP` and locale formatting). Missing translation keys fail TypeScript/CI checks.
3. **Language-neutral domain keys:** System `Category` records, error codes, and `Reconciliation` statuses are keyed by stable ASCII identifiers (e.g., `groceries`, `housing`, `internal_transfer`) rather than English or Spanish display names. Display labels live in i18n catalogs (or localized metadata for custom Household categories).
4. **Locale-aware ingestion vs. neutral ledger:** `StatementSource` parsers handle bank-specific source formatting (e.g., Banco Falabella's Spanish headings, `DD/MM/YYYY` dates, and `.` thousands separators) and store normalized `Transaction` rows with untouched `rawDescription`.
5. **Locale-parameterized AI narratives:** `packages/ai` narrative/insight ports (`InsightNarrator`) take `locale: 'es' | 'en'` explicitly so explanations and savings suggestions match the viewing `Member`'s language.

## Consequences

- **Positive:** Partners can independently use English or Spanish in the same `Household` without duplicating data or categories.
- **Positive:** Adding a third language later (e.g., `pt-BR` for regional expansion) only requires adding a message catalog and AI prompt locale instruction, with zero schema migration.
- **Negative:** Every UI feature and new `Category` requires both `en` and `es` copy up front (enforced by CI/type checks to prevent drift).
