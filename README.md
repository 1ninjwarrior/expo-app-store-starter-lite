# Expo App Store Starter (Lite)

A free, MIT-licensed Expo SDK 57 starter with the account parts App Review asks about:

- Expo Router with native tabs, a first-launch onboarding and modal screens
- Supabase auth: **Sign in with Apple** (native, nonce-checked) and **email** (6-digit code or magic link, PKCE)
- **In-app account deletion** (guideline 5.1.1(v)), which also **revokes the Sign in with Apple token** with Apple
  from a small server route (ES256 client secret signed with `crypto.subtle`, no dependencies)
- Privacy, terms and support pages served from the same API on **EAS Hosting**
- A Supabase migration with row level security, plus tests (`npm test`)

## Want subscriptions, AI quotas and cloud backup too?

The full kit adds RevenueCat subscriptions (paywall, restore, a server webhook that writes an `entitlements`
table and ignores out-of-order events), per-user daily AI quotas with refunds, offline-first SQLite data with
cloud backup and two-phone conflict handling, an example feature that ties it together, and an App Review
checklist. **[Get the full kit ($29)](https://1ninjwarrior.github.io/expo-app-store-starter/)**

## Setup

```sh
npm install
cp .env.example .env                    # Supabase URL + publishable key, a random API token
cp server/env.example server/.env.local # same values + the Supabase secret key (+ APPLE_* for revocation)
npx supabase link --project-ref YOUR_PROJECT_REF && npx supabase db push && npx supabase config push
npm run server                          # terminal 1: API on :8090
npx expo start                          # terminal 2
```

Rename things in `src/config.ts`, `app.json` (name, slug, scheme, bundle id) and `supabase/config.toml`
(project id, redirect URLs, Apple `client_id`). Sign in with Apple needs a development build
(`npx eas-cli@latest build --profile development --platform ios`).

Deploy the API and legal pages:

```sh
cd server && npm run export && npx eas-cli@latest deploy --environment production --prod
```

Set the server values from `server/env.example` on EAS first
(`npx eas-cli@latest env:set --name SUPABASE_SECRET_KEY --visibility sensitive --environment production`).

## Checks

```sh
npx tsc --noEmit && npx expo lint && npm test
```

## License

MIT. See `LICENSE`.
