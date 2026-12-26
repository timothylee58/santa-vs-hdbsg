# Christmas editions

The repository root builds Santa vs. HDB for Singapore. The malaysia/ directory contains the standalone Santa vs. Pangsapuri app. Run npm ci, npm test and npm run build in the directory for the edition you want. Each build outputs its own dist/ folder.

| Live site | Render branch | Build directory on that branch |
| --- | --- | --- |
| santa-vs-hdb.onrender.com | main | root |
| santa-vs-hdb-sg.onrender.com | release/santa-hdb-sg | root |
| santa-vs-pangsapuri-my.onrender.com | release/santa-pangsapuri | root |
| santa-vs-pangsapuri.onrender.com | release/santa-pangsapuri | root |

Keep the Supabase configuration separate. Singapore uses delivery_rounds and delivery_votes. Malaysia uses the santa_my_ tables and RPCs. Use each edition’s own .env.local and setup.sql. The release branches are independent, so pushing main alone does not update the regional services.

## V2 · Causeway Cup

The root and malaysia builds use the same shared/ engine, artwork, UI and competition client. For each standalone release branch include shared/ at the root. In the standalone Malaysian copy, change ../../shared/ to ../shared/ in src/entry.js and ../shared/ to shared/ in the package test command. Run npm test and npm run build per edition. Keep the Classic environment variables unchanged. Use ?mode=classic for voting, or visit existing ?room= invitations, #kamera and #jejak-santa directly.

Each run has three hearts and up to six choices including two different random incidents. A correct choice earns 15 points and a successful delivery adds 10. Three misses end the run. The cup ranks each team by mean score including failed runs. Team is the edition played, independent of GPS. XP, badges and bests are per browser origin and edition. Clearing site data resets progress.

The one-time shared/competition.sql migration runs only on audit-sys. Its private schema holds two totals and a capped pool of 16,384 anonymous ticket slots. The public RPCs grant no direct table access. One anonymous browser ID per origin, one current run at a time. A busy slot, expired ticket, run under two seconds or network error keeps the result local. The server recalculates scores and consumes the ticket atomically. This is casual play. The client knows the puzzle seed and anonymous IDs can be reset, so never use the leaderboard for prizes. No subscriptions, paid services, scheduled jobs or accounts required. Refresh standings manually. V2 makes one standings request at load and at most two additional requests per run.

## Real-time 3D
WebGL 2 starts an articulated Santa with the corresponding regional actors and skyline. Each timed challenge lasts 12 simulation seconds. The two untimed incidents use numbered gifts. Hold A/D or the arrows and press Space for the route action. Hold Space to protect the parcel during rain. Pause on focus loss and resume manually. Existing localized cast recordings are played as short cues. The illustrated option runs automatically if WebGL is unavailable. Both versions use the same XP and competition contract. The Malaysian build deduplicates Three.js for the shared renderer.
