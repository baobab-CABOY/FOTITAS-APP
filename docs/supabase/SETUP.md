# FOTITAS cloud setup (Supabase), one time

Project: `https://licbayemstksbuuetezs.supabase.co` (free plan). The app holds only the **publishable** key (`sb_publishable_…`), which is public by design; the database rules in `schema.sql` decide what it can do. **Never** put the `service_role` / secret key in the app or the repo.

## Steps (owner, in the Supabase dashboard)
1. ~~SQL Editor → run `schema.sql`~~ **Done 2026-12-01 by Claude via the Supabase connector** (tables, RLS, triggers, bucket, grants). For a new project: SQL Editor → paste all of `docs/supabase/schema.sql` → Run (safe to re-run).
2. **Authentication → Sign In / Providers → Email**: keep Email on. "Confirm email" can stay on.
3. **Authentication → Emails → Templates**: in **Magic Link** *and* **Confirm signup**, add the code line, e.g. `<p>Your FOTITAS code: <b>{{ .Token }}</b></p>` (keep the link too). The app asks for this code, which works inside Bluefy. A tapped link opens Safari, not Bluefy.
4. **Authentication → URL Configuration**: Site URL `https://baobab-caboy.github.io/FOTITAS-APP/`; add Redirect URLs `https://baobab-caboy.github.io/FOTITAS-APP/**`.
5. Check: **Storage** shows a public bucket `community`; **Table Editor** shows `profiles settings posts likes reports blocks`.

## Free plan notes (checked 2026-12-01, supabase.com/pricing)
- Free: 500 MB database, 1 GB file storage, 5 GB egress, 50,000 monthly active users, no card.
- The project **pauses after 1 week without activity**; unpause with one click in the dashboard.
- The built-in email sender is rate-limited (a handful of emails per hour); fine for testing. Before launch, add your own SMTP (e.g. Resend, Postmark) under Authentication → Emails → SMTP.

## Moderation
- 3 reports set `posts.hidden = true` (hidden for everyone except the author).
- Review: Table Editor → `posts` → filter `hidden = true` → set `hidden` back to `false`, or delete the row (and its files under Storage → `community/<user id>/`).
- `reports` shows who reported what; `blocks` is per user.
