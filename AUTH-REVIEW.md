# RoStack deployment

## Supabase and Vercel

Use the existing Marketplace environment variables on Vercel. The app accepts `NEXT_PUBLIC_SUPABASE_URL` with `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`. The routes that verify uploads and sign media use `SUPABASE_SECRET_KEY` or the legacy `SUPABASE_SERVICE_ROLE_KEY` exclusively on the server.

Apply the migrations in `supabase/migrations` in chronological order. Then import the three demo attachments into their private bucket with `node --env-file=<deployment-env> scripts/import-demo-assets.mjs <project-hostname>`. Use an isolated project for previews that run write tests. Vercel's existing Marketplace configuration assigns the production project to both Preview and Production.

## Authentication

Set the Site URL to `https://www.rostack.lol`. Allow the production callback at both approved hosts and allow exact recovery redirects ending in `/auth/callback?flow=recovery`. Keep email confirmation enabled and use a verified custom SMTP sender for public sign-ups and password resets.

In the signup template, use `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=email`. In the password reset template, use `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&amp;type=recovery`. The token-hash links work when the email is opened on another device.

## Moderation

Create a standard RoStack account for each administrator. A trusted database operator assigns access by inserting that account's Auth UUID into `private.rostack_administrators`. The normal app roles have no role-assignment privileges. Moderation writes require a reason and are recorded in `private.rostack_moderation_audit`.

Published downloads use signed attachment links valid for 60 seconds. Signed preview image and video links are valid for five minutes so videos can seek. Hiding a resource stops new URLs from being issued. Existing URLs expire on their original schedule.
