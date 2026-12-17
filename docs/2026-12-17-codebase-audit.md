# Showboxd codebase audit (2026-12-17)

## Verdict

The look and the basic pages are a reasonable start, and the code is small (about 2,700 lines). The weak part is underneath: the database is not described anywhere in the repo, the code ignores its own database types, and reading and writing data is spread across pages and buttons. On top of that sit a few bugs that lose or misreport user data, and some screens that show invented content.

None of this calls for a rewrite from zero.

## How this was checked

- Read every source file under `app/`, `components/` and `scripts/`, plus the config files.
- `npm run typecheck`: passes.
- `npm run lint`: 0 errors, 2 warnings (both in `heroSection.tsx`).
- `npm run build`: fails on this machine because there is no `.env.local`. With placeholder values it succeeds.
- `npm audit`: 22 vulnerable packages (2 critical, 9 high, 10 moderate, 1 low).
- Searched git history for leaked keys and committed `.env` or `.sql` files: found none.

**Update, later the same day:** the Supabase project is reachable again. With `.env.local` in place the build succeeds and `/`, `/shows` and `/shows/all` load. Confirmed against the running app: a one-season show says "1 Seasons", `/shows/all` lists 48 of the 60 shows, and `/shows/abc` returns success instead of "not found".

**Not checked:** the app was not tried in a browser, and the database schema, access rules and saving of data were not examined. Other behavior described below comes from reading the code.

## 1. Foundations

These make every later change riskier. Fix them first.

### 1.1 The database exists only inside Supabase
There are no migrations or SQL files. Tables, views (`most_watched_shows`, `show_avg_ratings`), access rules (RLS), constraints, the step that creates a `users` row at sign-up, and the `users` storage bucket are all missing from the repo. If the project is gone, they have to be rebuilt from guesswork. [database.types.ts](../database.types.ts) records column names and types only.

**Fix:** keep the schema as migration files in the repo, whichever database you end up on.

### 1.2 The database types are never used
[client.ts](../app/utils/supabase/client.ts) and [server.ts](../app/utils/supabase/server.ts) create untyped clients, so query results are not checked against `database.types.ts`. That is why the type check passes while [the show page](../app/shows/%5Bslug%5D/page.tsx#L118) reads `show.season`, which does not exist: a one-season show says "1 Seasons". Elsewhere the types are retyped by hand and forced with `as`.

**Fix:** pass `Database` to the clients, delete the hand-written types, and fix what the compiler then reports.

### 1.3 There is no data layer
[queries.ts](../app/utils/supabase/queries.ts) holds a few reads. Most pages query the database themselves, and three components write to it straight from the browser ([dialog.tsx](../components/dialog.tsx), [showDetailAside.tsx](../components/showDetailAside.tsx), [nav.tsx](../components/nav.tsx) reads). The same save logic is written more than once, with different results. Changing database or login provider means editing nearly every page.

**Fix:** one place for reads and one for writes, with validation on the server.

### 1.4 A fresh clone cannot run
There is no `.env.example` and no setup instructions, and the variable name in Supabase's own setup snippet (`..._PUBLISHABLE_KEY`) is not one the code reads. [README.md](../README.md) is an early plan that no longer matches: it describes one interaction table (there are two) and 1–5 stars (ratings are stored 0–10).

### 1.5 The catalog has no link back to TMDB
[testTmdb.mjs](../scripts/testTmdb.mjs) is the only way shows get in. It:
- does not store the TMDB id, so seasons and episodes cannot be fetched for existing shows;
- matches shows by name, so two shows with the same name overwrite each other;
- takes one hard-coded page of popular shows and prints SQL to paste by hand;
- imports `dotenv`, which is not installed, so it does not run.

This blocks episode ratings and progress tracking.

### 1.6 No tests and no automated checks
Nothing runs on push. The only workflow is the keep-alive.

## 2. Bugs

### High: user data is lost or wrong

| Problem | Where |
|---|---|
| Editing a logged review resets the watch date to today and marks all seasons watched, then saves over the old values. The form loads only rating and comment. | [dialog.tsx:92-102](../components/dialog.tsx#L92-L102), [178-188](../components/dialog.tsx#L178-L188) |
| "I finished the show" is ticked by default, including for ongoing shows. | [dialog.tsx:97](../components/dialog.tsx#L97) |
| A comment without stars is saved as a rating of 0, which lowers averages (the browse page counts it; the view's definition is unknown). | [dialog.tsx:177-182](../components/dialog.tsx#L177-L182) |
| Search and filters apply to an unordered set of 48 shows, not the catalog. | [shows/all:105-168](../app/shows/all/%5B%5B...slug%5D%5D/page.tsx#L105-L168) |
| The same page downloads all reviews and watch records to count them. Supabase caps a response (1,000 rows by default), so counts would silently become wrong. | [shows/all:110-121](../app/shows/all/%5B%5B...slug%5D%5D/page.tsx#L110-L121) |
| The show page takes the 4 newest reviews and then drops those without text, so it can say "No reviews yet" when written reviews exist. | [reviews.tsx:35-47](../components/reviews.tsx#L35-L47) |
| The profile's "Reviews" count never exceeds 6 and leaves out ratings without text. | [profile:51-57](../app/profile/%5Bslug%5D/page.tsx#L51-L57) |

### Medium

| Problem | Where |
|---|---|
| A review by a user with no picture passes an empty image source on the review page, which breaks it. Other pages use a default. | [review page:171](../app/shows/%5Bslug%5D/reviews/%5BreviewId%5D/page.tsx#L171) |
| A show with no streaming list or no poster breaks the show page. Both columns allow empty values. | [show page:26](../app/shows/%5Bslug%5D/page.tsx#L26), [74](../app/shows/%5Bslug%5D/page.tsx#L74) |
| "Popular this week" uses when the record was first created, not when the show was watched. | [shows/all:112-121](../app/shows/all/%5B%5B...slug%5D%5D/page.tsx#L112-L121) |
| Watch dates use UTC, so "today" can be off by a day. | [dialog.tsx:95](../components/dialog.tsx#L95), [184](../components/dialog.tsx#L184) |
| Failed saves from the star and Save/Watched/Like buttons only log to the console. The button just flips back. | [showDetailAside.tsx:60-63](../components/showDetailAside.tsx#L60-L63), [149-151](../components/showDetailAside.tsx#L149-L151) |
| The login listener queries the database inside its callback, which Supabase warns can deadlock. | [nav.tsx:53-59](../components/nav.tsx#L53-L59) |
| With no shows, the home page points at `/placeholder.png`, which does not exist. | [heroSection.tsx:79](../app/sections/heroSection.tsx#L79) |
| Database errors are ignored on reads, so an outage looks like an empty site. There are no error or loading screens, and missing pages return success instead of "not found". | whole app |

### Low
- `cache()` is given a new object each call, so it never reuses a result ([queries.ts:32](../app/utils/supabase/queries.ts#L32), [81](../app/utils/supabase/queries.ts#L81)).
- `revalidate = 3600` on the home page has no effect: the page reads cookies and is rendered on every request ([page.tsx:10](../app/page.tsx#L10)).
- Filters do not reflect the address bar, "Clear filters" does not reapply, and the results page has no filters to refine ([showsBrowseFilters.tsx](../components/showsBrowseFilters.tsx)).
- The results heading says "Popular shows this week" for any search.
- Shows with more than 24 seasons are cut off in the log form.

## 3. Security

| Severity | Finding |
|---|---|
| High | The installed Next.js (16.2.1) has published advisories, several rated critical, including remote code execution. `npm audit` offers 16.5.3 as the fix. Do this before putting the app back online. |
| Unknown | The browser writes to the database directly, so the only protection is Supabase's access rules. They are not in the repo and could not be checked. Verify that users can change only their own rows, and that ratings are limited to the valid range. |
| Low | The keep-alive job uses the service key, which bypasses all access rules, just to insert a row. |
| Low | `supabase/.temp/` (project and organization ids, not secrets) is committed to a public repo. |

## 4. Things that are not real

Settle these before anyone else uses the app: build each one or remove it.

- Every review page shows the same three invented comments, which talk about Stranger Things ([review page:8-39](../app/shows/%5Bslug%5D/reviews/%5BreviewId%5D/page.tsx#L8-L39)).
- "+50000 users" on the home page ([heroSection.tsx:67](../app/sections/heroSection.tsx#L67)).
- A row of streaming service logos in the place where sites usually list sponsors or partners.
- Buttons that do nothing: "Show your activity", "Add to lists", "Share", "Like", "Reply", the comment box and the "more" menu.
- Comment and like counts fixed at 0.
- The page description is still "Generated by create next app".
- Sign-up says "You're logged in!" even though it asks for an email confirmation link, which may be required first.

## 5. Structure and interface

- Star ratings are implemented 7 times, review cards 4 times, and `firstRelation` 3 times.
- `@/` points to `app/`, so `components/` is imported with `../../..`, and shared code sits inside the routes folder.
- The design assumes a dark background, but [globals.css](../app/globals.css#L3-L31) turns the background white for light-mode users while much text stays white.
- The review grid needs 375px per column, which overflows narrow phones ([reviews/page:123](../app/shows/%5Bslug%5D/reviews/page.tsx#L123)).
- Star buttons on the show page have no labels for screen readers.
- There is no password reset and no way to change a username or picture.

## 6. The Supabase project

The project is up and holds 60 shows, 3 users, 18 reviews and 28 watch records. It can pause again: the keep-alive workflow is switched off (GitHub disables schedules in public repos after 60 days without activity). It also could not report failure, because `curl` runs without `--fail`.

## Suggested order

1. Back up the Supabase schema and data.
2. Upgrade Next.js.
3. Get the database into the repo as migrations, and make a fresh clone runnable.
4. Turn on the database types.
5. Move reads and writes into a data layer, fixing the high bugs on the way.
6. Only then add seasons and episodes.
