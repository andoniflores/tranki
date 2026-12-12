# 0004: TypeScript Monorepo and Web-First PWA Stack

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

Tranki needs to be accessible on both desktop web (deep financial dashboards, statement uploads, spending reallocation) and mobile (quick household check-ins for partners), while staying fast to iterate for a small team and avoiding duplicated business logic.

## Decision

1. **Single-language TypeScript monorepo (`pnpm` + `Turborepo`):**
   - `packages/core`: Pure domain types, integer `CLP`/currency math, `Reconciliation`, `ReallocationScenario` engine, Zod schemas.
   - `packages/db`: **PostgreSQL** + **Drizzle ORM** schema, migrations, and tenant-scoped queries.
   - `packages/parsers`: Pluggable `StatementSource` adapters (starting with Banco Falabella).
   - `packages/ai`: Model-agnostic AI port/adapters (ADR-0003).
   - `apps/web`: **Next.js (App Router)** configured as a mobile-first **PWA** with **Tailwind CSS v4**, **shadcn/ui**, and **Recharts/ECharts**.
2. **Web + PWA first, Expo mobile second:** Ship the responsive installable PWA first to validate the core product with household + friends without App Store review delays or mobile IAP fees. Add `apps/mobile` (**Expo / React Native**) in the same monorepo once native features (like iOS/Android Share Sheet PDF ingestion directly from bank apps) become high-priority.
3. **Repo-native, tool-agnostic agent context:** Keep project knowledge in `AGENTS.md`, `.agents/skills/`, `GLOSSARY.md`, `docs/adr/`, and GitHub Issues so any AI coding assistant (Gemini, Claude, Codex, Cursor) operates with the same engineering constraints.

## Consequences

- **Positive:** 100% shared domain, validation, and parser logic between web, background workers, and future native mobile apps.
- **Positive:** Fastest path to putting a working app on both partners' phones and desktop browsers.
- **Negative:** No native OS Share Sheet on iOS/Android until `apps/mobile` (Expo) is added.
- **Revisit when:** Core ingestion and savings dashboards are stable and mobile Share Sheet / push UX becomes a top user request.
