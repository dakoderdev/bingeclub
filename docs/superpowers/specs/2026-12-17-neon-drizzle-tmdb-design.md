# Move to Neon, Drizzle and TMDB (design)

## Why
Showboxd is becoming a real app: Letterboxd for TV. Supabase pauses when idle, the schema lives only there, it has no seasons or episodes, and the catalog is pasted in by hand.

## Goals
- The database stays available without manual restores, and its structure is versioned in the repo.
- Shows, seasons and episodes come from TMDB.
- Every watch or rewatch is its own diary entry. Episodes, seasons and whole shows can be rated.
- Progress through a show can be calculated.

## Non-goals
Comments, review likes, custom lists, image uploads, visual redesign.

## Anti-goals
Losing existing users' data. Mirroring TMDB's catalog. Letting anyone write another user's rows.

## Approaches
| Question | Options | Chosen |
|---|---|---|
| Model | Relational; document | Relational: the data is mostly links and aggregates |
| Database | Neon; Turso (SQLite dialect); paid always-on host | Neon: Postgres that wakes itself |
| TMDB data | Save on first use; ids only; full mirror | Save on first use: history loads from our database without copying the catalog |

## Schema
| Table | Holds | Rules |
|---|---|---|
| auth tables | Managed by Neon Auth | |
| `profiles` | user id, username, avatar URL | username unique |
| `shows` | TMDB id (key), name, poster, first air date, status, `fetched_at` | |
| `seasons` | TMDB id (key), show, number, name, `fetched_at` | unique (show, number) |
| `episodes` | TMDB id (key), season, number, name, air date, `fetched_at` | unique (season, number) |
| `diary_entries` | user, show, optional season or episode, watched date, rating, review text, created | rating 1 to 10 (half stars); never both season and episode; no uniqueness, so rewatches work |
| `library` | user, show, saved, liked | one row per user and show |

- A season or episode on a diary entry must belong to its show.
- **Watched date may be empty**, meaning "watched or rated, date unknown".
- **Average rating:** each user's latest rating for that exact target, then averaged.
- **Progress:** distinct episodes watched out of aired episodes. A season or show entry counts all the episodes it covers. Specials (season 0) are excluded.
- **Popular:** diary entries in the period. While there are too few, show TMDB's popular list, labelled as such.

## TMDB
- Called only from the server; the token is never sent to the browser.
- Search and browse ask TMDB, with caching. Cast, crew, description and streaming providers are fetched live and cached, not stored.
- The first save or log of a show writes its row. Seasons and episodes are written when first needed.
- Stored rows are refreshed when stale: daily for airing shows, monthly otherwise, never older than six months.
- The site credits TMDB.

## Access
Supabase's access rules go away. Every write goes through a server function that takes the user from the session, never from input. Database credentials stay on the server.

## Migration, in order
1. Back up Supabase (data and structure).
2. Add the Drizzle schema and migrations; create a Neon development branch.
3. Add the TMDB client.
4. Import existing data. Shows are matched to TMDB by name and year, with unmatched ones reviewed by hand. Each review becomes a diary entry; watched flags without a review become undated entries; recorded seasons become season entries; saved and liked go to `library`.
5. Switch `app/utils/data/` to Drizzle and TMDB.
6. Switch login to Neon Auth, keeping email and Google. Existing users are matched by email; password users may need a reset.
7. Remove Supabase, including the keep-alive workflow.

Steps 5 and 6 go live together, since user ids come from the login system.

## Left to the builder
File layout, caching mechanism, index choices, and confirming Neon Auth, Drizzle and TMDB behavior against their current documentation and terms.
