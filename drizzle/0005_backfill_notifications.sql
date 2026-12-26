DROP INDEX "notifications_inbox";--> statement-breakpoint
ALTER TABLE "notifications" ALTER COLUMN "created_at" DROP NOT NULL;--> statement-breakpoint
CREATE INDEX "notifications_inbox" ON "notifications" USING btree ("recipient_id","created_at" DESC NULLS LAST,"id" DESC NULLS LAST);
--> statement-breakpoint
INSERT INTO "notifications" ("recipient_id", "actor_id", "created_at")
SELECT f."followed_id", f."follower_id", f."created_at"
FROM "follows" f
WHERE NOT EXISTS (
  SELECT 1 FROM "notifications" n
  WHERE n."recipient_id" = f."followed_id"
    AND n."actor_id" = f."follower_id" AND n."review_id" IS NULL
);
--> statement-breakpoint
INSERT INTO "notifications" ("recipient_id", "actor_id", "review_id", "created_at")
SELECT d."user_id", l."user_id", l."review_id", NULL
FROM "review_likes" l
JOIN "diary_entries" d ON d."id" = l."review_id"
WHERE d."review" IS NOT NULL AND d."user_id" <> l."user_id"
  AND NOT EXISTS (
    SELECT 1 FROM "notifications" n
    WHERE n."recipient_id" = d."user_id"
      AND n."actor_id" = l."user_id" AND n."review_id" = l."review_id"
  );
