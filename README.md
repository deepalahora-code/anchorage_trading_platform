# Anchorage Digital MVP

Institutional crypto custody platform built with Next.js 15, Supabase, and a strict TypeScript stack.

## Prerequisites
- Node.js 20+
- pnpm
- Supabase CLI

## Setup
1. Clone the repo.
2. Copy `.env.local.example` to `.env.local` and fill values.
3. Run database migration in Supabase SQL Editor (or via Supabase CLI) using the migration in `supabase/migrations/`.
4. Install dependencies: `pnpm install`
5. Start dev server: `pnpm dev`

## Project Structure
- `src/app/` App Router pages, layouts, route handlers
- `src/components/` UI primitives and feature components
- `src/lib/` shared utilities, Supabase helpers, env validation, types
- `supabase/migrations/` SQL migrations
- `.github/workflows/` CI workflows

## Supabase
Dashboard: https://supabase.com/dashboard