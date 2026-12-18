CREATE TABLE "diary_entries" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "diary_entries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"show_id" integer NOT NULL,
	"season_id" integer,
	"episode_id" integer,
	"watched_on" date,
	"rating" smallint,
	"review" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "diary_rating_range" CHECK ("diary_entries"."rating" between 1 and 10),
	CONSTRAINT "diary_one_target" CHECK ("diary_entries"."season_id" is null or "diary_entries"."episode_id" is null)
);
--> statement-breakpoint
CREATE TABLE "episodes" (
	"tmdb_id" integer PRIMARY KEY NOT NULL,
	"show_id" integer NOT NULL,
	"season_id" integer NOT NULL,
	"number" integer NOT NULL,
	"name" text NOT NULL,
	"air_date" date,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "episodes_season_number" UNIQUE("season_id","number"),
	CONSTRAINT "episodes_id_show" UNIQUE("tmdb_id","show_id")
);
--> statement-breakpoint
CREATE TABLE "library" (
	"user_id" text NOT NULL,
	"show_id" integer NOT NULL,
	"saved" boolean DEFAULT false NOT NULL,
	"liked" boolean DEFAULT false NOT NULL,
	CONSTRAINT "library_user_id_show_id_pk" PRIMARY KEY("user_id","show_id")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_username_unique" UNIQUE("username")
);
--> statement-breakpoint
CREATE TABLE "seasons" (
	"tmdb_id" integer PRIMARY KEY NOT NULL,
	"show_id" integer NOT NULL,
	"number" integer NOT NULL,
	"name" text NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "seasons_show_number" UNIQUE("show_id","number"),
	CONSTRAINT "seasons_id_show" UNIQUE("tmdb_id","show_id")
);
--> statement-breakpoint
CREATE TABLE "shows" (
	"tmdb_id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"poster_path" text,
	"first_air_date" date,
	"status" text,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_show_id_shows_tmdb_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("tmdb_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_season_fk" FOREIGN KEY ("season_id","show_id") REFERENCES "public"."seasons"("tmdb_id","show_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_episode_fk" FOREIGN KEY ("episode_id","show_id") REFERENCES "public"."episodes"("tmdb_id","show_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episodes" ADD CONSTRAINT "episodes_season_fk" FOREIGN KEY ("season_id","show_id") REFERENCES "public"."seasons"("tmdb_id","show_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library" ADD CONSTRAINT "library_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library" ADD CONSTRAINT "library_show_id_shows_tmdb_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("tmdb_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seasons" ADD CONSTRAINT "seasons_show_id_shows_tmdb_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("tmdb_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "diary_user_created" ON "diary_entries" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "diary_show" ON "diary_entries" USING btree ("show_id");