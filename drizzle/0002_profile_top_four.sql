CREATE TABLE "profile_top_shows" (
	"user_id" text NOT NULL,
	"show_id" integer NOT NULL,
	"position" smallint NOT NULL,
	CONSTRAINT "profile_top_shows_user_id_position_pk" PRIMARY KEY("user_id","position"),
	CONSTRAINT "profile_top_shows_user_show" UNIQUE("user_id","show_id"),
	CONSTRAINT "profile_top_shows_position" CHECK ("profile_top_shows"."position" between 1 and 4)
);
--> statement-breakpoint
ALTER TABLE "profile_top_shows" ADD CONSTRAINT "profile_top_shows_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profile_top_shows" ADD CONSTRAINT "profile_top_shows_show_id_shows_tmdb_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("tmdb_id") ON DELETE cascade ON UPDATE no action;