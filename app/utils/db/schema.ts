import { sql } from "drizzle-orm";
import { boolean, check, date, foreignKey, index, integer, pgTable, primaryKey, smallint, text, timestamp, unique } from "drizzle-orm/pg-core";

const fetchedAt = () => timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow();

/** User ids come from the login provider, so they are stored as text. */
export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey(),
  username: text("username").notNull().unique(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Uploaded profile pictures: small square JPEGs, base64. profiles.avatar_url points at them. */
export const avatars = pgTable("avatars", {
  userId: text("user_id").primaryKey().references(() => profiles.userId, { onDelete: "cascade" }),
  data: text("data").notNull(),
});

export const shows = pgTable("shows", {
  tmdbId: integer("tmdb_id").primaryKey(),
  name: text("name").notNull(),
  posterPath: text("poster_path"),
  firstAirDate: date("first_air_date"),
  status: text("status"),
  fetchedAt: fetchedAt(),
});

export const seasons = pgTable(
  "seasons",
  {
    tmdbId: integer("tmdb_id").primaryKey(),
    showId: integer("show_id").notNull().references(() => shows.tmdbId, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    name: text("name").notNull(),
    fetchedAt: fetchedAt(),
  },
  (t) => [unique("seasons_show_number").on(t.showId, t.number), unique("seasons_id_show").on(t.tmdbId, t.showId)],
);

export const episodes = pgTable(
  "episodes",
  {
    tmdbId: integer("tmdb_id").primaryKey(),
    showId: integer("show_id").notNull(),
    seasonId: integer("season_id").notNull(),
    number: integer("number").notNull(),
    name: text("name").notNull(),
    airDate: date("air_date"),
    fetchedAt: fetchedAt(),
  },
  (t) => [
    unique("episodes_season_number").on(t.seasonId, t.number),
    unique("episodes_id_show").on(t.tmdbId, t.showId),
    foreignKey({ name: "episodes_season_fk", columns: [t.seasonId, t.showId], foreignColumns: [seasons.tmdbId, seasons.showId] }).onDelete("cascade"),
  ],
);

/** One row per watch or rewatch of a show, a season or an episode. */
export const diaryEntries = pgTable(
  "diary_entries",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id").notNull().references(() => profiles.userId, { onDelete: "cascade" }),
    showId: integer("show_id").notNull().references(() => shows.tmdbId),
    seasonId: integer("season_id"),
    episodeId: integer("episode_id"),
    /** Empty means watched or rated, date unknown. */
    watchedOn: date("watched_on"),
    /** Half stars: 1 to 10. */
    rating: smallint("rating"),
    review: text("review"),
    containsSpoilers: boolean("contains_spoilers").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("diary_rating_range", sql`${t.rating} between 1 and 10`),
    check("diary_one_target", sql`${t.seasonId} is null or ${t.episodeId} is null`),
    // A season or episode must belong to the entry's show.
    foreignKey({ name: "diary_season_fk", columns: [t.seasonId, t.showId], foreignColumns: [seasons.tmdbId, seasons.showId] }),
    foreignKey({ name: "diary_episode_fk", columns: [t.episodeId, t.showId], foreignColumns: [episodes.tmdbId, episodes.showId] }),
    index("diary_user_created").on(t.userId, t.createdAt),
    index("diary_show").on(t.showId),
  ],
);

export const reviewLikes = pgTable("review_likes", {
  userId: text("user_id").notNull().references(() => profiles.userId, { onDelete: "cascade" }),
  reviewId: integer("review_id").notNull().references(() => diaryEntries.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.userId, t.reviewId] }), index("review_likes_review").on(t.reviewId)]);

/** One row per person followed. */
export const follows = pgTable("follows", {
  followerId: text("follower_id").notNull().references(() => profiles.userId, { onDelete: "cascade" }),
  followedId: text("followed_id").notNull().references(() => profiles.userId, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.followerId, t.followedId] }),
  index("follows_followed").on(t.followedId),
  check("follows_not_self", sql`${t.followerId} <> ${t.followedId}`),
]);

export const notifications = pgTable("notifications", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  recipientId: text("recipient_id").notNull().references(() => profiles.userId, { onDelete: "cascade" }),
  actorId: text("actor_id").notNull().references(() => profiles.userId, { onDelete: "cascade" }),
  // A notification without a review is a follow.
  reviewId: integer("review_id").references(() => diaryEntries.id, { onDelete: "cascade" }),
  // Review likes recorded before notifications have no timestamp.
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  readAt: timestamp("read_at", { withTimezone: true }),
}, (t) => [
  check("notifications_not_self", sql`${t.actorId} <> ${t.recipientId}`),
  index("notifications_inbox").on(t.recipientId, t.createdAt.desc().nullsLast(), t.id.desc()),
  index("notifications_unread").on(t.recipientId).where(sql`${t.readAt} is null`),
  index("notifications_actor").on(t.actorId),
  index("notifications_review").on(t.reviewId),
]);

export const library = pgTable(
  "library",
  {
    userId: text("user_id").notNull().references(() => profiles.userId, { onDelete: "cascade" }),
    showId: integer("show_id").notNull().references(() => shows.tmdbId),
    saved: boolean("saved").notNull().default(false),
    liked: boolean("liked").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.userId, t.showId] })],
);

/** The show whose image tops someone's profile. No row means no banner. */
export const profileBanners = pgTable("profile_banners", {
  userId: text("user_id").primaryKey().references(() => profiles.userId, { onDelete: "cascade" }),
  showId: integer("show_id").notNull().references(() => shows.tmdbId, { onDelete: "cascade" }),
});

export const profileTopShows = pgTable("profile_top_shows", {
  userId: text("user_id").notNull().references(() => profiles.userId, { onDelete: "cascade" }),
  showId: integer("show_id").notNull().references(() => shows.tmdbId, { onDelete: "cascade" }),
  position: smallint("position").notNull(),
}, (t) => [
  primaryKey({ columns: [t.userId, t.position] }),
  unique("profile_top_shows_user_show").on(t.userId, t.showId),
  check("profile_top_shows_position", sql`${t.position} between 1 and 4`),
]);
