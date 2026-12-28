CREATE TABLE "live_workouts" (
	"client_id" uuid PRIMARY KEY NOT NULL,
	"program_id" uuid NOT NULL,
	"day_id" text NOT NULL,
	"title" text NOT NULL,
	"exercises" jsonb NOT NULL,
	"rows" jsonb NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"client_id" uuid NOT NULL,
	"sender" text NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"read_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "birth_date" date;--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "height_cm" integer;--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "weekly_days" integer;--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "request_message" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "clients" ADD COLUMN "link" text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "city" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "bio" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "code" text;--> statement-breakpoint
UPDATE "trainers" SET "code" = upper(substr(md5(random()::text || "user_id"::text), 1, 8));--> statement-breakpoint
ALTER TABLE "trainers" ALTER COLUMN "code" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "trainers" ADD COLUMN "listed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "live_workouts" ADD CONSTRAINT "live_workouts_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_workouts" ADD CONSTRAINT "live_workouts_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_client_id_clients_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "messages_client_idx" ON "messages" USING btree ("client_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "clients_one_request" ON "clients" USING btree ("user_id") WHERE link <> 'active';--> statement-breakpoint
ALTER TABLE "trainers" ADD CONSTRAINT "trainers_code_unique" UNIQUE("code");