# Personal Wardrobe — Project Rules & Agent Guidelines

This document defines permanent rules for working on the **Personal Wardrobe** mobile application (private Digital Wardrobe and Outfit Planner for Android and iOS).

## Current Project Stack

- **Runtime / Framework:** React Native `0.86.3`, Expo SDK `57` (`~57.0.34`), React `19.2.3`
- **Language:** JavaScript (ES modules) — no TypeScript
- **Styling:** React Native `StyleSheet` using centralized tokens in `src/theme/`
- **Navigation:** Expo Router (installed; routes live in `src/app/`)
- **Backend:** Supabase (Auth, PostgreSQL with RLS, private image storage). SQL lives in `supabase/migrations/`
- **Default Branch:** `main`

## Permanent Rules

1. **JavaScript only. Never use TypeScript.** Do not add `.ts`, `.tsx`, `tsconfig.json`, `typescript`, or `@types/*` packages.
2. **Use Expo and React Native.** Keep dependencies and APIs compatible with Expo SDK 57 on both Android and iOS.
3. **Use Expo Router if selected for navigation.** Do not introduce competing navigation libraries unless explicitly requested.
4. **Use React Native `StyleSheet`, not Tailwind.** Do not add NativeWind, Tailwind CSS, or inline-heavy styling systems; import design tokens from `src/theme/`.
5. **Use Supabase for backend services.** Do not introduce alternative backend platforms unless explicitly approved.
6. **Every user's wardrobe and images must remain private.** Enforce strict Row Level Security (RLS) scoped to `auth.uid()` on all tables and private storage buckets with short-lived signed URLs.
7. **Never expose Supabase service-role keys in the mobile app.** Only public anon/publishable keys may ever be referenced on the client.
8. **Do not introduce paid APIs or paid services.** Stay strictly within free, open-source, or zero-budget tiers.
9. **Avoid unnecessary dependencies.** Reuse built-in React Native, Expo, and JavaScript capabilities before installing packages.
10. **Reuse existing components and code.** Check `src/components/`, `src/hooks/`, `src/theme/`, `src/utils/`, and `src/validation/` before creating new helpers or UI primitives.
11. **Never rewrite unrelated files.** Make minimal, surgical edits scoped strictly to the task.
12. **Work on the existing `main` branch.** Do not create a new Git repository or switch branches unless explicitly requested.
13. **Never commit automatically.** Do not run `git commit` or `git push` unless explicitly instructed by the user.
14. **Do not implement tasks outside the current prompt.** Wait for explicit approval before moving to the next stage.

## Directory Layout

- `src/features/auth/` — Authentication UI, state, and feature logic
- `src/features/wardrobe/` — Wardrobe item management and filtering
- `src/features/outfits/` — Outfit builder and saved outfits
- `src/features/recommendations/` — Rule-based outfit recommendation engine and UI
- `src/features/profile/` — User profile, preferences, and account settings
- `src/components/` — Reusable shared UI components
- `src/services/` — External service clients and data-access modules (e.g., Supabase)
- `src/hooks/` — Reusable custom React hooks
- `src/constants/` — App-wide static constants (taxonomy, categories, limits)
- `src/theme/` — Centralized design tokens (colors, typography, spacing, radii, shadows)
- `src/utils/` — Pure utility helpers
- `src/validation/` — Input and schema validation helpers
- `tests/` — Automated tests
