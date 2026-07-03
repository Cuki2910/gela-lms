<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# GELA LMS — Project Memory & Guide

## Project Overview
This project is a production-ready Learning Management System (LMS) custom-built for **GELA Education** (https://gela.edu.vn/).

### Brand Identity & Design Tokens
*   **Name:** GELA LMS (or GELA online)
*   **Primary Green:** `#72bf44` (oklch(0.70 0.18 133))
*   **Secondary Gold:** `#ffd101` (oklch(0.85 0.18 85))
*   **Support Hotline:** `028 3836 1663`
*   **Support Email:** `info@gela.edu.vn`
*   **Slogan:** Your Bridge to International Success

## Tech Stack
*   **Framework:** Next.js 16 (App Router, React 19, TypeScript strict mode)
*   **UI:** shadcn/ui + Tailwind CSS v4 + Lucide React
*   **Database:** SQLite via Drizzle ORM (using `better-sqlite3`) for local development
*   **Auth:** Auth.js v5 (NextAuth) credential provider
*   **Business Logic:** Feature-based architecture inside `src/features/` and `src/server/`

## Project Commands
*   `npm run dev` — Start Next.js development server
*   `npm run build` — Production build
*   `npm run lint` — ESLint checks
*   `npm run typecheck` — TypeScript compile check
*   `npm run check` — Full build check (lint + typecheck + build)

## Project Structure
```txt
src/
  app/                    # Next.js routes and layouts (keep thin, import from features)
    (auth)/               # Authentication pages (login, forgot-password, reset-password)
    (dashboard)/          # Authenticated dashboard layouts and modules
    api/                  # REST and SSE API endpoints
  components/
    ui/                   # shadcn/ui primitive components
    layout/               # Layout components (sidebar, header, mobile-nav)
    shared/               # Shared general components (data-table, avatar, file-upload)
  features/               # Modular features containing actions, queries, types, and components
    auth/
    courses/
    lessons/
    quizzes/
    assignments/
    gradebook/
    messages/
    notifications/
    calendar/
    users/
  server/                 # Core server logic (database clients, schemas, auth configurations, emails)
    db/                   # Drizzle setup, schema definitions, and migrations
    auth/                 # Session check, password hashing, and route guards
    storage/              # S3/R2 storage integration
    email/                # Transactional email templates (Resend)
  lib/                    # Reusable utils, validators, constants, routes
  hooks/                  # Custom react hooks
  types/                  # Global typescript typings
```

## Current Project State (Completed Work)
1.  **Rebranding:** Project configured with GELA colors, logo, metadata, and support info.
2.  **Scaffolding:** Directory layout and `.gitkeep` placeholders created for all features.
3.  **Database:** Drizzle setup completed with SQLite (`drizzle.config.ts`, `src/server/db/index.ts`, `users.ts`, `roles.ts` schemas).
4.  **Auth Routing:** Login page customized with Gela layout, forgot-password and reset-password stub pages created.
5.  **Dashboard Shell:** Core layout structure created at `src/app/(dashboard)/layout.tsx`.

## Coding Guidelines
*   Use the Data Access Layer (DAL) pattern: Server Actions validate inputs (Zod) -> perform permission checks -> delegate queries to DAL under `src/features/*/queries.ts` or `src/features/*/actions.ts`.
*   Maintain 2-space indentation.
*   Do not write business logic directly inside the App Router page files; keep pages thin and import component containers from `features`.
*   Never write raw SQL; use Drizzle's query builder.

@docs/plans/gela-lms-rebuild-plan-v2.md
