# CalmWords — Preview

This is the complete code of the interactive CalmWords **preview** you reviewed.
It is a single self-contained file: `index.html` (HTML + CSS + JavaScript in one file, no build step).

## What this is / is not

- ✅ Public homepage, US/UK toggle (spelling, prices, emergency resources), matching questionnaire, counselor profiles, pricing, demo checkout, demo messaging dashboard, quiet mode.
- ❌ Not the production SaaS yet: no real accounts/login, no Stripe payments, no Supabase database, no real counselor messaging, no clinical service. All counselors and data are demo data. Do not take real customers or payments on this preview.

## Deploy on Hostinger (fastest)

1. hPanel → Websites → your domain → File Manager.
2. Open `public_html`.
3. Upload `index.html` from this package (replace any existing `index.html` / delete `default.php` if present).
4. Visit your domain — the preview is live. Enable free SSL in hPanel → Security → SSL if not already on.

## Upload to GitHub, then deploy to Hostinger

1. On GitHub, create a new repository, e.g. `calmwords`.
2. Upload `index.html` and this `README.md` to the repo root (Add file → Upload files), commit to `main`.
3. In Hostinger hPanel → Websites → your domain → Advanced → GIT: connect the repository, branch `main`, install path `public_html`, then Deploy. Future pushes can be redeployed from there (or enable auto-deployment if your plan offers it).

## Next phase (production build)

The full platform from your prompt — Next.js + TypeScript, Supabase auth/database/realtime, Stripe subscriptions, customer/counselor/admin dashboards, regional /us/ and /uk/ SEO — is a separate codebase that needs its own repository, environment variables, and qualified legal/clinical review before launch.
