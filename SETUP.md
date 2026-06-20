# DesignVault — Setup Guide

## Prerequisites

- Node.js 20+
- A Supabase project
- Vercel account (for deployment)

---

## 1. Install Dependencies

```bash
cd design-vault
npm install
```

---

## 2. Configure Environment Variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API → anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Settings → API → service_role secret key |
| `DATABASE_URL` | Supabase → Settings → Database → Connection string (Transaction mode, port 6543) |
| `DIRECT_URL` | Supabase → Settings → Database → Connection string (Session mode, port 5432) |
| `NEXTAUTH_SECRET` | Run: `openssl rand -base64 32` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` for dev, your domain for prod |

---

## 3. Run the Database Migration

Open your Supabase project → SQL Editor, then paste and run the contents of:

```
supabase/migrations/001_initial_schema.sql
```

This creates all tables, enums, RLS policies, indexes, storage buckets, and the auth trigger.

---

## 4. Generate Prisma Client (optional — for type-safe queries)

```bash
npm run db:generate
npm run db:push
```

---

## 5. Run in Development

```bash
npm run dev
```

Open `http://localhost:3000` — you'll be redirected to `/login`.

---

## 6. First Run

1. Click **Sign up** and create an account
2. Your user record is auto-created by the Supabase Auth trigger
3. Start by creating your first project at `/projects/new`

---

## 7. Deploy to Vercel

```bash
npx vercel
```

Set all environment variables in Vercel dashboard → Project Settings → Environment Variables.

Update `NEXT_PUBLIC_APP_URL` to your production domain.

---

## Architecture

```
src/
├── app/
│   ├── (auth)/          # Login, Signup, Forgot/Reset Password
│   └── (dashboard)/     # All authenticated pages
│       ├── dashboard/   # Overview + stats
│       ├── projects/    # Project list + create + detail + versions
│       ├── versions/    # Cross-project version list
│       ├── feedback/    # All feedback across projects
│       ├── timeline/    # Global activity feed
│       ├── analytics/   # Charts & metrics
│       ├── assets/      # File library
│       ├── clients/     # Client management
│       └── settings/    # Account & preferences
├── components/
│   ├── ui/              # Radix UI design system
│   ├── layout/          # Sidebar + Header
│   ├── projects/        # Project-specific components
│   ├── versions/        # Version cards, feedback, history
│   ├── feedback/        # Feedback list
│   ├── clients/         # Client dialogs
│   └── shared/          # Activity timeline, etc.
├── lib/
│   ├── supabase/        # Client, Server, Middleware helpers
│   ├── actions/         # Server Actions (auth, projects, versions, feedback, clients, storage)
│   ├── validations/     # Zod schemas
│   ├── hooks/           # useToast
│   └── stores/          # Zustand (sidebar state)
├── types/               # TypeScript interfaces + DB types
└── middleware.ts         # Auth guard
```

---

## Key Features

| Feature | Location |
|---|---|
| Auto version numbering | `lib/actions/versions.ts` → `generateVersionNumber()` |
| Version history / rollback | `version_history` table + `restoreVersion()` action |
| Activity logging | Every action writes to `activities` table |
| Row Level Security | `supabase/migrations/001_initial_schema.sql` |
| File uploads | `lib/actions/storage.ts` → Supabase Storage |
| Collapsible sidebar | `components/layout/sidebar.tsx` + Zustand store |

---

## Supabase Real-time (optional enhancement)

To enable real-time feedback notifications, add to your version detail page:

```ts
const channel = supabase
  .channel(`version-${versionId}`)
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'feedback', filter: `version_id=eq.${versionId}` }, (payload) => {
    // Update local state
  })
  .subscribe();
```

---

## Tech Stack

- **Next.js 15** (App Router, Server Actions)
- **TypeScript** + **Zod** validation
- **Tailwind CSS** + **Radix UI** (no MUI/Ant/Chakra)
- **Supabase** (Auth, PostgreSQL, Storage, Realtime)
- **Prisma** (optional ORM layer)
- **Zustand** (client state)
- **Framer Motion** (sidebar animation)
- **Lucide React** (icons)
