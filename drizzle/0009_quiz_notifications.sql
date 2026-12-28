ALTER TABLE "notifications" ALTER COLUMN "actor_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "quiz_play_id" integer;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_quiz_play_id_quiz_plays_id_fk" FOREIGN KEY ("quiz_play_id") REFERENCES "public"."quiz_plays"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notifications_quiz_play" ON "notifications" USING btree ("quiz_play_id");--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_source" CHECK (("notifications"."actor_id" is null) <> ("notifications"."quiz_play_id" is null));