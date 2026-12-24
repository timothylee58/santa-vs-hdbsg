# Santa vs. Pangsapuri — Malaysia Edition

A Malaysian-themed adaptation of [Santa vs. the HDB](https://github.com/timothylee58/santa-vs-hdbsg) preserving its Vite, Three.js, Supabase Database + Realtime voting and 12-second server-controlled round flow.

Santa arrives at **Pangsapuri Seri KL**, a fictional Kuala Lumpur apartment building. The audience decides: **Naik lif** or **Guna ampaian**. The game keeps synchronized rounds, QR joining, sound, 3D fallback, and replay.

Changes: tropical skyline, fictional apartment, warung, LRT, simplified KL Tower / twin-tower silhouette, local Bahasa Melayu/Manglish humor, and midnight stop at Kuala Lumpur. Original vote keys `lift` and `pole` remain unchanged.

## Setup

Run `npm ci`, `npm test`, `npm run build`, and `npm run dev`. Copy `.env.example` to `.env.local` and provide the **publishable** key and URL from Supabase. On a **fresh Supabase project**, apply `setup.sql` and `migrations/002_rounds.sql` in that order. Deploy as a separate Render static site with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

**Database isolation:** This branch retains the original generic tables `delivery_votes`, `delivery_rounds` and database RPC functions. Use a separate Supabase project for the Malaysian live game. A new default room does not isolate tables or functions. Do not rerun migrations against the live Singapore production DB.

The Singapore deployment and `main` branch are not modified. The 3D skyline is stylised, not geographically precise.
