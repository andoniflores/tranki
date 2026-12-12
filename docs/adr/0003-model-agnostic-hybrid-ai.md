# 0003: Model-Agnostic AI and Rule-First Categorization

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Transaction categorization, anomaly detection, and savings suggestions benefit from LLMs, but:
1. Developer tooling and LLM providers evolve quickly (we may switch away from Gemini depending on token limits, cost, or subscription changes).
2. Running an LLM per transaction row does not scale economically for a free/low-cost public SaaS tier.
3. Unconstrained LLM responses introduce schema drift and hallucinated numbers ("slop").

## Decision

1. **Deterministic rules run first:** Categorization resolves in strict order:
   1. `Household`-specific `CategorizationRule`s (including user corrections auto-promoted to rules).
   2. Shared Chilean merchant catalog (`CategorizationRule`s for common merchants like `JUMBO`, `LIDER`, `COPEC`, `ENEL`, `METRO`).
   3. AI fallback **only** for unresolved merchants.
2. **Batch and deduplicate AI lookups:** Group unresolved transactions by normalized merchant string before calling an LLM so 50 rows from the same merchant consume 1 lookup, and cache resolved mappings.
3. **Model-agnostic `packages/ai` boundary:** All LLM calls go through narrow domain ports (`TransactionClassifier`, `InsightNarrator`) implemented with the **Vercel AI SDK** (`ai`) + strict **Zod** structured output schemas. Provider and model selection are controlled purely by environment configuration (`AI_PROVIDER`, `AI_MODEL`).
4. **Math in SQL/TypeScript, narrative in AI:** Savings projections and `ReallocationScenario` simulations are computed deterministically; LLMs only explain verified numbers and detect qualitative patterns.

## Consequences

- **Positive:** Switching between Gemini, Claude, OpenAI, or local Ollama models is a configuration change, not a code rewrite.
- **Positive:** Most Chilean transactions categorize instantaneously at **$0 token cost**, protecting SaaS unit economics.
- **Positive:** Zero risk of LLM arithmetic hallucinations in financial reports.
