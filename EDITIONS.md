# Christmas editions

The repository root builds Santa vs. HDB for Singapore. The malaysia/ directory contains the standalone Santa vs. Pangsapuri app. Run npm ci, npm test and npm run build in the directory for the edition you want. Each build outputs its own dist/ folder.

| Live site | Render branch | Build directory on that branch |
| --- | --- | --- |
| santa-vs-hdb.onrender.com | main | root |
| santa-vs-hdb-sg.onrender.com | release/santa-hdb-sg | root |
| santa-vs-pangsapuri-my.onrender.com | release/santa-pangsapuri | root |
| santa-vs-pangsapuri.onrender.com | release/santa-pangsapuri | root |

Keep the Supabase configuration separate. Singapore uses delivery_rounds and delivery_votes. Malaysia uses the santa_my_ tables and RPCs. Use each edition’s own .env.local and setup.sql. The release branches are independent, so pushing main alone does not update the regional services.
