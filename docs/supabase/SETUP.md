# FOTITAS cloud setup (Supabase), one time

**Since V1.5.2 accounts are username + password.** Required: Authentication → Sign In / Providers → Email → **Confirm email OFF** (accounts use a never-mailed address `<username>@users.baobab-caboy.github.io`). Email sending is not used, so templates and SMTP are not needed for now.

**Reset a password by hand:** check the person's recovery email in Table Editor → `recovery`, then in SQL Editor (or ask Claude via the Supabase connector): `update auth.users set encrypted_password = extensions.crypt('NEW-TEMP-PASSWORD', extensions.gen_salt('bf')) where email = 'username@users.baobab-caboy.github.io';` and send them the temporary password. Automatic reset needs custom SMTP + an Edge Function (later).

Project: `https://licbayemstksbuuetezs.supabase.co` (free plan). The app holds only the **publishable** key (`sb_publishable_…`), which is public by design; the database rules in `schema.sql` decide what it can do. **Never** put the `service_role` / secret key in the app or the repo.

## Steps (owner, in the Supabase dashboard)
1. ~~SQL Editor → run `schema.sql`~~ **Done 2026-12-01 by Claude via the Supabase connector** (tables, RLS, triggers, bucket, grants). For a new project: SQL Editor → paste all of `docs/supabase/schema.sql` → Run (safe to re-run).
2. **Authentication → Sign In / Providers → Email**: keep Email on. "Confirm email" can stay on.
3. **Email templates: optional.** Supabase locks template editing until custom SMTP is set up (seen 2026-12-01). Since V1.5.1 the app accepts the **pasted link** from the default email, so nothing is needed now. Later, with SMTP (e.g. Resend), add `<p>Your FOTITAS code: <b>{{ .Token }}</b></p>` to **Magic Link** and **Confirm signup** so people can type a code instead.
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
