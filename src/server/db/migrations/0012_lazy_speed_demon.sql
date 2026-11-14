ALTER TABLE "user" ADD COLUMN "tour_seen_at" timestamp;--> statement-breakpoint
UPDATE "user" SET "tour_seen_at" = now();