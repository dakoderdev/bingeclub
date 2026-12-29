<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

Commit style: `feat: add review likes and spoiler warnings`.

## Keep Vercel requests low

Every request to our domain counts against a monthly Vercel quota, even cached ones and probably those to preview links. Before adding anything that makes requests, work out how many it makes with 1,000 people using the site.

- Lint blocks polling timers and list links without a `prefetch` choice. Fix the cause rather than disabling the rule.
- Load TMDB images straight from TMDB through `app/utils/imageLoader.ts`, never through Vercel's image resizer.
- Images in `public/` are cached by browsers for a day (`next.config.ts`). Rename a file when you change it.
- Cache responses that are the same for everyone. Never publicly cache anything personal.
- Test on localhost rather than preview links. To see prefetching, use `npm run build` and `npm start`; it is off in dev.

## Where a rule belongs

Put each rule as high as it will go: code that can't be wrong, then types and lint, then a test, and only then a note here.

- Tests cover rules that protect what people have saved, by running the real actions (`tests/diary.test.ts`). Add one when such a bug gets through, not for every function.
- `npm test` uses an in-memory database, never the live one. `bash scripts/check.sh` runs every check.
