CREATE TABLE "profile_banners" (
	"user_id" text PRIMARY KEY NOT NULL,
	"show_id" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profile_banners" ADD CONSTRAINT "profile_banners_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_banners" ADD CONSTRAINT "profile_banners_show_id_shows_tmdb_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("tmdb_id") ON DELETE cascade ON UPDATE no action;