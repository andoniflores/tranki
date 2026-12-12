# 0001: Statement-First Ingestion and Deterministic Reconciliation

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Tranki initially targets households in Chile starting with **Banco Falabella** (Cuenta Corriente and Tarjeta CMR), with plans to expand to other Chilean banks and public users.

Chile's CMF *Sistema de Finanzas Abiertas* (Ley Fintec N° 21.521 / NCG 514 & NCG 569) has a mandatory start date of July 3, 2027, with bank data interfaces rolling out afterward. Commercial aggregators/scrapers (e.g., Fintoc) introduce recurring per-user cost, brittle scraping maintenance, and user reluctance to share bank credentials (*clave de internet*).

Meanwhile, Banco Falabella provides downloadable PDF/spreadsheet *cartolas* and *estados de cuenta*, plus email purchase/TEF notifications.

## Decision

1. **Adapter-based `StatementSource` pipeline:** Ingestion is modeled behind a `StatementSource` interface producing normalized `Statement` + `Transaction` records. Initial adapters target **Banco Falabella Cuenta Corriente** and **Tarjeta CMR** statements (PDF/XLSX), followed by optional **bank notification email parsing** for real-time updates and TEF recipient enrichment.
2. **Zero bank credentials stored:** Tranki does not collect or store bank passwords/RUT claves. Open Banking (SFA) or aggregator connectors can be added later as new `StatementSource` adapters without changing the core ledger.
3. **Mandatory deterministic `Reconciliation`:** Every parsed `Statement` must pass `openingBalance + credits - debits === closingBalance` in integer minor currency units (`CLP` pesos) before committing transactions. Unreconciled parses fail loudly and surface line-level diagnostics instead of silently corrupting dashboards.
4. **LLM-free numeric parsing:** Amounts, dates, and balances are extracted deterministically (or verified strictly against statement totals). LLMs are never trusted for arithmetic.

## Consequences

- **Positive:** Immediate utility for Banco Falabella users, strong privacy/trust positioning for a public launch, and zero credential liability.
- **Positive:** Exact peso-level accounting integrity across dashboards and savings projections.
- **Negative:** Users must upload statements (or set up email forwarding) until SFA Open Finance APIs become available in 2027+.
- **Revisit when:** Banco Falabella / Chilean banks expose live CMF SFA OAuth APIs, or if paying users strongly demand automated pre-SFA syncing via an aggregator.
