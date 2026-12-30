# Heartlink

Heartlink is an adults-only social dating app. Members discover profiles through shared interests and communities; private chat becomes available after a mutual like.

## Stack

- Next.js App Router, React, and TypeScript
- Supabase Auth, Postgres, row-level security, and Realtime

## Run locally

1. Install Node.js 20.9 or newer and npm.
2. Create a Supabase project and copy its project URL and publishable/anon key.
3. Create `.env.local` from `.env.example` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Run `supabase/migrations/20261230000000_heartlink.sql` in the Supabase SQL Editor.
5. In Supabase Auth settings, configure the site's local URL (`http://localhost:3000`) and your email confirmation settings.
6. Run `npm ci`, then `npm run dev` and open `http://localhost:3000`.

The migration creates the profile, private birth-date, like, match, community, block, report, and message tables. Exact birth dates are private; only age is shown on discovery profiles. Row-level security limits profile access, community membership visibility, and conversations to their intended participants. The migration also enables Realtime for messages.

## Current MVP

- Email/password registration with server-side 18+ date-of-birth validation
- Profile setup with relationship goals, city, bio, and interests
- Profile discovery, likes, and database-created mutual matches
- Interest communities and shared-community discovery
- Private real-time messaging for matches
- Block and report actions

For a live launch, configure production email delivery, privacy/terms pages, moderation workflows for reports, and a verified domain in Supabase Auth.
