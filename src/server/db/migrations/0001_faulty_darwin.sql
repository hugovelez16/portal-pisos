CREATE TABLE "property" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"alias" text NOT NULL,
	"street_type" text NOT NULL,
	"street_name" text NOT NULL,
	"street_number" text NOT NULL,
	"block" text,
	"staircase" text,
	"floor" text,
	"door" text,
	"postal_code" text NOT NULL,
	"municipality" text NOT NULL,
	"province" text NOT NULL,
	"address_extra" text,
	"land_registry" text,
	"deed_url" text,
	"cadastral_reference" text,
	"notes" text,
	"archived_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "property" ADD CONSTRAINT "property_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "property_owner_id_idx" ON "property" USING btree ("owner_id");--> statement-breakpoint
CREATE UNIQUE INDEX "property_owner_cadastral_reference_uidx" ON "property" USING btree ("owner_id","cadastral_reference");