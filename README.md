# Todo

**Following**
- [x] Follow button and counts on profiles
- [ ] Followers and Following lists, opened from the counts
- [ ] Find people: search by username
- [ ] Activity feed of what the people you follow watch and review

**More social features** (friends' feedback: more reasons to come back)
- [ ] Reply to reviews
- [ ] Notifications for new followers and review likes
- [x] Show quiz: test how well you know a show, then challenge a friend to beat your score
- [x] Notifications when someone beats your quiz score
- [x] Share buttons and link previews for shows, reviews, profiles and quizzes

**App**
- [x] Installable app (PWA) with an offline page
- [ ] Decide what else should work offline
- [ ] Diary button on your profile: everything you watched across all shows, by day, with same-day episodes in one row and rewatches marked (undated logs need their own group)
- [ ] Give the design its own identity; friends say it looks too much like Letterboxd

# Planned data structure:

**Shows table** (seeded once, never written to by users)
- show_id, name, description, seasons, ongoing, age_rating
- img_vertical, img_horizontal
- streaming_sites (JSON array)
- cast (JSON array of objects: name, character, photo)
- crew (JSON array of objects: name, role)

**Users table**
- user_id, username, email, password_hash, created_at

**User top shows table** (max 4 rows per user)
- id, user_id → Users, show_id → Shows, position (1–4)

**Show interactions table** (one row per user per show)
- interaction_id, user_id → Users, show_id → Shows
- watched (boolean), saved (boolean), liked (boolean)
- star_count (nullable 1–5)
- review_text (nullable)
- created_at, updated_at

**Review likes table** (one row per like)
- id, interaction_id → ShowInteractions, user_id → Users