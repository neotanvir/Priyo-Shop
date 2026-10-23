# Priyo Shop — AI Development Guide

## Project Overview

Priyo Shop (`https://priyo-shop.xyz`) is a fast, mobile-first Bangladeshi
e-commerce site focused on affordable shawls for men and women (retail prices
mostly below BDT 500). It was derived from the Bitoron codebase with all
reseller functionality (reseller pricing, wallets, deposits, commissions,
settlements, withdrawals) removed. Standard retail pricing only.

Repository: `neotanvir/Priyo-Shop` (private). This is an **independent** project:
never push to, deploy to, or point a database at the original Bitoron
repository, website, database or media.

## Technology Stack

- Next.js 15 (App Router, Turbopack), React 19, TypeScript (strict)
- Tailwind CSS 4, lucide-react
- Prisma 6 with **MySQL** (`provider = "mysql"`); Better Auth (Prisma adapter, `mysql`)
- ESLint 9, npm

## Coding Standards

- Server Components by default; `"use client"` only for leaf interactivity.
- Strict TypeScript — no `any`. Shared domain types live in `src/lib/types/`.
- Keep the storefront light: no carousels (one exception, requested by the
  owner: the admin-managed homepage slider, server-rendered with no slider
  library and an eager first image), no catalogue-wide client-side
  filtering. Listings are server-rendered, filtered/sorted/paginated in the
  database (`src/lib/storefront/`), and every listing query is bounded.
- Money is always `formatTaka()` from `src/lib/format.ts`; prices are the real
  selling price (`Product.price`), never a computed reseller price.
- MySQL specifics: string `contains` is case-insensitive via collation (no
  `mode: "insensitive"`); JSON path filters take a JSONPath string
  (`path: "$.Colour"`); raw SQL uses backtick identifiers; long text columns need
  `@db.Text`; indexed string columns stay within `VarChar(191|255)`.
- Do not claim a product is genuine Kashmiri/pashmina/wool/etc. unless product
  data supports it. Sample products carry `Product.isDemo = true` and render a
  visible "Demo" badge.

## Git Workflow

- Work on feature branches; small, descriptive commits.
- Never force-push `main`. Do not deploy from this repository without the
  owner's explicit approval — there is no standing authorization.

## Before Finishing Any Task

- `npx tsc --noEmit`, `npm run lint`, `npm run test:regression`, `npm run build`
  must pass (build works without a database connection).
- Update `docs/changelog.md` for user-facing changes and keep `docs/` accurate.
- Never commit `.env` files, credentials, or database dumps.
