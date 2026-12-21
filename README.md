# Personal Wardrobe

A private digital wardrobe and outfit planner for **Android and iOS**.
Add your clothes, shoes, bags and accessories with photos, build outfits from what you own,
and get rule-based outfit ideas. Each person's data is private to their own account.

- **Stack:** Expo SDK 57, React Native, Expo Router, JavaScript, `StyleSheet`
- **Backend:** Supabase (Auth, Postgres with Row Level Security, private Storage). All free-tier friendly.
- **No paid APIs.** Recommendations are plain rules (category pairing + colour harmony), not AI.

---

## 1. What you need

- Node.js 20 or newer (https://nodejs.org) and npm
- A free Supabase account (https://supabase.com)
- The **Expo Go** app on your phone (for quick testing), or an Android emulator / iOS simulator

## 2. Install the project

Open PowerShell in the project folder:

```powershell
npm install
```

(`.npmrc` already contains `legacy-peer-deps=true`, which this Expo version needs.)

## 3. Create your Supabase project

1. Go to https://supabase.com/dashboard and click **New project**. Choose a name, a strong
   database password (save it somewhere safe) and the region closest to you. Wait until it is ready.
2. **Run the SQL migrations** (this creates the tables, security rules and the private image bucket).
   Open **SQL Editor > New query**. Then, **one file at a time and in this order**, paste the full
   contents of each file, and press **Run**. Each must say "Success":
   1. `supabase/migrations/20260101000001_initial_schema.sql`
   2. `supabase/migrations/20260101000002_row_level_security.sql`
   3. `supabase/migrations/20260101000003_private_storage.sql`

   The files are safe to run again; they never delete data.
   (Prefer the command line? `supabase link` then `supabase db push` also works.)
3. **Check the result:** *Table Editor* shows `profiles, categories, wardrobe_items, item_images,
   outfits, outfit_items, user_preferences`. *Storage* shows a **private** bucket `wardrobe-images`.
4. **Email confirmation (important for testing).** Under **Authentication > Sign In / Providers >
   Email**, "Confirm email" is on by default, so new users must click a link in an email first.
   For quick local testing you can switch it off. The app handles both: with it on, registration
   shows "Check your email".
   - Supabase's built-in email sender is rate limited. For real users, set up your own SMTP later.

## 4. Add your Supabase keys to the app

Find the values in **Project Settings > API Keys** (and the project URL under **Data API**).

```powershell
Copy-Item .env.example .env
```

Open `.env` and replace the two placeholders:

| Variable | Value |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Your project URL, like `https://abcdxyz.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The **publishable** key (starts with `sb_publishable_`). The legacy **anon** key also works. |

> **Never** put the `secret` or `service_role` key in this app, in `.env`, or in Git.
> The app refuses to start if it detects one. `.env` is already in `.gitignore`.

## 5. Run the app

```powershell
npx expo start -c
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS), or press `a` (Android emulator),
`i` (iOS simulator, macOS only) or `w` (web browser). Use `-c` whenever you change `.env`.

First run: create an account, finish the short onboarding, then add your first item.

## 6. Features

- Register, log in, log out; the session is remembered; protected screens
- First-run onboarding, profile editing, style preferences (styles, favourite colours, default sort)
- Add, view, edit, delete items: name, category (Tops, Bottoms, Dresses, Outerwear, Shoes, Bags,
  Accessories), colour, size, description, photo (library or camera, replace or remove)
- Private photos: stored in a private bucket under `<your user id>/<item id>/...`, shown through
  one-hour signed links
- Search by name; filter by category and colour; sort; favourites; archive / restore; clear filters
- Outfits: create, view, edit, add/remove items, delete. Only your own items can be used.
- Dashboard: totals, counts per category, recently added, favourites, saved outfits
- Outfit ideas from your own closet; save an idea as an outfit with one tap or customise it first

## 7. Tests and checks

```powershell
npm test            # unit tests (validation, filters, recommendations, services, config checks)
npm run export:web  # compiles every screen; fails on any bundling error
npx expo install --check   # confirms packages match Expo SDK 57 (needs internet)
```

**Database security tests** (optional). They run the three migrations on a throw-away local
PostgreSQL database and check that one user cannot read, change or delete another user's rows,
images or outfits (36 checks). They need a local PostgreSQL 14+ with `psql` (Git Bash / WSL on Windows):

```bash
PGHOST=localhost PGUSER=postgres PGPASSWORD=yourpassword npm run test:sql
```

## 8. Build for phones

Free route with Expo's EAS Build (free tier has limited builds):

```powershell
npm install -g eas-cli
eas login
eas build:configure        # first time only
eas build --platform android --profile preview    # installable .apk
eas build --platform ios --profile preview        # needs a paid Apple developer account
```

Set the two `EXPO_PUBLIC_...` values as EAS environment variables
(`eas env:create`) or build locally with your `.env` present. Change the app ids
(`com.personalwardrobe.app`) in `app.json` to your own before publishing. Nothing is published
automatically.

## 9. Project layout

```
src/app/            screens and routes (Expo Router)
  (auth)/           login, register
  (tabs)/           Home, My Closet, Add Item, Outfits, Profile
  item/, outfit/    detail + edit screens
src/components/     shared UI parts   |  src/theme/  colours, type, spacing
src/features/       auth, wardrobe forms, outfit form, recommendations, profile
src/services/       all Supabase access (client, wardrobe, images, outfits, profiles)
src/validation/     form validation  |  src/utils/  filters, errors, images, dashboard
supabase/migrations/  the SQL (schema, RLS, storage)
tests/unit/         Jest tests        |  tests/sql/  database security tests
```

## 10. Security notes

- Row Level Security is on for every table; every policy checks `auth.uid()`.
- `outfit_items` and `item_images` use composite foreign keys, so the database itself rejects an
  outfit that contains another user's item.
- Storage policies only allow access to files whose first folder is your own user id.
- Only the public key is in the app. Environment values come from `.env`; nothing is hard-coded.

## 11. Known limits

- Not yet tried on a physical phone or simulator by the author of this code (see the delivery
  notes). Web, unit, database and scripted-browser checks were run.
- No "forgot password" flow and no in-app account deletion yet.
- With email confirmation on, the confirmation link opens in the browser; log in in the app after.
- The wardrobe list is loaded in one go (up to 1000 items) and filtered on the phone.
