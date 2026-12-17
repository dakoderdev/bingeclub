# Outage, loading and not-found states (design)

## Why
Supabase can pause or go down. Today every page then looks empty or says "not found", because the code can't tell "the database is down" from "this doesn't exist". The site should stay presentable and honest during an outage. Longer term the app leaves Supabase, so nothing here should deepen the dependency on it.

## Approaches considered
- **Honest gaps (chosen):** sections that need the database show a designed "temporarily unavailable" message, and loading placeholders while data arrives.
- Catalog snapshot in the repo: browsing keeps working during an outage. Rejected for now: the user prefers honest gaps.

## Goals
1. Every database read reports one of three outcomes: **data**, **not found**, or **unavailable** (error or no answer within a time limit, about 5 seconds).
2. One shared "unavailable" block, reused in each section, with a short message and a retry link. Error states have their own look, distinct from empty states.
3. A real "not found" page (proper 404) only when the database answered and the thing doesn't exist.
4. Loading placeholders (skeletons) for each page, shaped like its content: poster grids, show page header, review cards, profile.
5. A last-resort error screen, so an unexpected crash never shows a blank or default page.
6. Page by page:
   - Home: hero shows placeholder posters stored in the repo, and the top 10 and community reviews show the unavailable block in place of a bare heading.
   - Shows and Browse: unavailable block in place of the grid. An empty result says "no shows match".
   - Show page, review list, review page, profile: an unavailable screen in place of "not found".
   - Log in and sign up: a clear "accounts are unavailable right now" message instead of a raw error.
   - Nav: if the sign-in check fails, fall back to the Log In / Sign Up buttons (it already does).
7. The default profile picture moves into the repo, so it doesn't depend on Supabase.

## Non-goals
- Keeping the catalog browsable during an outage.
- The full data-layer rewrite and the other bugs in the audit, beyond what these states touch.
- A visual redesign: new blocks follow the existing look.

## Anti-goals
- Hiding outages behind empty states, or making a missing database look like missing content.
- Invented placeholder data presented as real.

## Left to the builder
Exact wording, time limit value, skeleton shapes, and how the three outcomes are typed. Follow the Next.js 16 docs in `node_modules/next/dist/docs/` for `loading`, `error` and `not-found` files. Verify by building against an unreachable Supabase address and loading every page.
