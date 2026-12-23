# VILLAGE ESPORTS

A responsive Free Fire MAX community tournament manager built with Next.js App Router, TypeScript, Tailwind CSS, Supabase and Lucide React.

## Local setup

1. Open a terminal in the existing `FF Locals` folder.
2. Install Node.js 20.9+ (Node.js 22 LTS recommended).
3. Run `npm install` and `npm run dev`.
4. Visit http://localhost:3000.

### Demo mode

Without Supabase URL and key, the application automatically runs in local demo mode with three upcoming tournaments. Create a player account at /signup. Use the same browser's login session to register for solo, duo or squad events, view entry statuses and read published room credentials.

Demo admin credentials (for local testing only):

- Email: admin@village.demo
- Password: VillageDemo2026!

Sign in and select Admin. Create and edit events, approve/reject entries, inspect and edit team rosters, publish rooms, enter rankings and scores, and select completed status to close a tournament. Rank 1 appears on the public leaderboard as the winner. Pending and approved entries reserve a slot; rejecting an entry releases it. Rejected entries may be resubmitted.

Local demo state is written to the ignored `.demo-data` directory, including salted password hashes and a generated session secret. Set DEMO_DATA_DIR to use an alternative persistent directory. The demo uses an in-process write queue and is designed for a single local server, with no production data or payment collection.

## Supabase setup

1. Create a Supabase project and open its SQL editor.
2. Apply the SQL files in `supabase/migrations/` in numeric order in a fresh database (or use the Supabase CLI migration workflow).
3. Copy `.env.example` to `.env.local`. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or the legacy anon key).
4. Enable email/password authentication. Configure the site's URL and allowed redirect URLs under Authentication settings. Email confirmation may be enabled.
5. Start the app and create your initial admin account using the signup form. Confirm its email if required. In the Supabase SQL editor, promote the specific account:

```sql
update public.profiles set role='admin' where email='YOUR_ADMIN_EMAIL';
```

6. Sign in as the promoted admin and create tournaments. The live database starts empty.

Keep the Supabase service-role key out of the application and browser. Registration uses an authenticated database function with a tournament row lock for atomic slot checks, ownership and duplicate UID prevention. RLS limits profile, roster, registration and room access to authorized accounts; only an admin may publish tournaments, statuses, rooms and results.

## Deployment

Use a Next.js-compatible Node hosting platform such as Vercel. Import this project's source, provide the Supabase URL and public key in the deployment environment, and deploy using the standard `npm run build` command. Update Supabase Authentication's site URL and redirect allow-list to match your deployed domain. Use HTTPS and create your admin via the SQL promotion step above. Demo mode is intended solely for local evaluation and its default admin must never be exposed publicly.

## Checks

- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`

Automated tests exercise registration validation, duplicate owners and UIDs, slot capacity, rejected slot release, closed events, credential checks, signed sessions and the admin-role guard. With a connected Supabase instance, additionally verify RLS with separate player and admin accounts, room visibility and concurrent registrations.

## Payment status

Administrators can configure an informational entry fee per tournament. Fees are stored as integer paise in Supabase and copied into each registration when it is submitted. Players see the fee and independent payment status on their dashboard. The registration receipt provides a WhatsApp contact link with a prefilled message to the official admin number (917007312254). Payment status is manually recorded by authorized administrators only.

Actual payment collection remains disabled. No checkout, UPI payment details, payment-provider integration, pooled prize distribution, deposit or withdrawal is implemented. The receipt instructs players not to send money until eligibility under applicable Indian gaming regulations and payment-provider requirements have been confirmed. Prize descriptions default to non-cash community recognition.
