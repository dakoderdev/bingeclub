CREATE TABLE "quiz_plays" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "quiz_plays_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"round_id" text NOT NULL,
	"user_id" text,
	"guest_id" text,
	"nickname" text,
	"picks" jsonb NOT NULL,
	"seconds" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quiz_plays_round_user" UNIQUE("round_id","user_id"),
	CONSTRAINT "quiz_plays_round_guest" UNIQUE("round_id","guest_id"),
	CONSTRAINT "quiz_plays_player" CHECK (("quiz_plays"."user_id" is not null and "quiz_plays"."nickname" is null and "quiz_plays"."guest_id" is null) or ("quiz_plays"."user_id" is null and "quiz_plays"."nickname" is not null and "quiz_plays"."guest_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "quiz_rounds" (
	"id" text PRIMARY KEY NOT NULL,
	"show_id" integer NOT NULL,
	"seed" integer NOT NULL,
	"question_ids" text[] NOT NULL,
	"locale" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quiz_plays" ADD CONSTRAINT "quiz_plays_round_id_quiz_rounds_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."quiz_rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_plays" ADD CONSTRAINT "quiz_plays_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_rounds" ADD CONSTRAINT "quiz_rounds_show_id_shows_tmdb_id_fk" FOREIGN KEY ("show_id") REFERENCES "public"."shows"("tmdb_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "quiz_plays_round_nickname" ON "quiz_plays" USING btree ("round_id",lower("nickname"));--> statement-breakpoint
CREATE INDEX "quiz_plays_user" ON "quiz_plays" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "quiz_plays_guest" ON "quiz_plays" USING btree ("guest_id");