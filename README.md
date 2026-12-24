# Santa vs. Pangsapuri — Malaysia Edition

A Malaysian Christmas apartment voting game derived from Santa vs. the HDB. Santa arrives at fictional Pangsapuri Seri KL; everyone votes between Naik lif and Guna ampaian. The stylized 3D skyline, tracker, QR joining, 12-second rounds and synchronized results are preserved.

## Run
1. In the approved Supabase project, run `setup.sql` **once**. It creates only `santa_my_*` tables and RPCs, uses RLS, and registers those tables with Realtime. It does not touch the Singapore schema.
2. Copy `.env.example` to `.env.local` and set the project URL and **publishable** key (never a service-role key).
3. Node 22.12+: `npm ci && npm test && npm run build`. Use `npm run dev` for local development.
4. Deploy only the `release/santa-pangsapuri` branch as a separate Render static site, publish `dist`, with the two VITE variables configured at build time.

## Voting
Use a unique room link (`?room=demo-2026`), open on two browsers and join via QR. Start a round, vote, wait for the result, and replay. Direct public table writes are denied; the vote and close RPCs lock the same round. One ballot per generated browser UUID per round, not verified identity. This is a public party game, not a secure election. The visible vote split is withheld by the UI only; the public read API exposes raw ballot choices and random UUIDs for Realtime/counts. Do not use for confidential voting. No additional paid project is required when using the approved shared free-tier project; its resource quotas are shared.

No deployment to Singapore main is required.

## 3D finale audio

Turn on the speaker in the header or scene. Malay, English and Mandarin each have a 17-second AI-voiced dialogue track for each ending. The effects mix is separate, so changing languages leaves the lift and laundry sounds running. The player loads the selected language and both effects tracks on opt-in. Captions and mouth animation work with audio off.

Keep each replacement voice track aligned with the cues in `src/finale.js`. Run `node scripts/mouth.mjs` with FFmpeg installed and commit the regenerated `src/mouth.json` with the MP3s. The animation samples speech intensity every 25 ms. Building the site uses the committed data and needs no audio service or FFmpeg.

## Regional releases

Deploy the same Malaysian release to both `santa-vs-pangsapuri` and `santa-vs-pangsapuri-my` on Render. Use the same Malaysian public environment variables for both. Singapore's `santa-vs-hdb` and `santa-vs-hdb-sg` follow `main` and use Singapore's separate voting configuration. Keep each group on its own branch. Sound settings and voter IDs are stored per browser origin, so share one link per party.
