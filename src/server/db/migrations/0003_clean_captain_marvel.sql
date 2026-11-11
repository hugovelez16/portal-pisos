CREATE TABLE "lease" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"property_id" uuid NOT NULL,
	"tenant_id" uuid NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"termination_date" date,
	"base_rent_cents" bigint NOT NULL,
	"deposit_cents" bigint,
	"pass_through_service_types" text[] DEFAULT '{}'::text[] NOT NULL,
	"signed_contract_url" text,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "lease_end_after_start_check" CHECK ("lease"."end_date" > "lease"."start_date"),
	CONSTRAINT "lease_termination_range_check" CHECK ("lease"."termination_date" is null or ("lease"."termination_date" >= "lease"."start_date" and "lease"."termination_date" <= "lease"."end_date")),
	CONSTRAINT "lease_base_rent_check" CHECK ("lease"."base_rent_cents" > 0),
	CONSTRAINT "lease_deposit_check" CHECK ("lease"."deposit_cents" is null or "lease"."deposit_cents" > 0)
);
--> statement-breakpoint
CREATE TABLE "tenant" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"id_type" text,
	"id_number" text,
	"phone" text,
	"email" text,
	"id_document_url" text,
	"notes" text,
	"archived_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "tenant_id_type_check" CHECK ("tenant"."id_type" in ('dni', 'nie', 'passport', 'other')),
	CONSTRAINT "tenant_id_pair_check" CHECK (("tenant"."id_type" is null) = ("tenant"."id_number" is null))
);
--> statement-breakpoint
ALTER TABLE "lease" ADD CONSTRAINT "lease_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lease" ADD CONSTRAINT "lease_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lease" ADD CONSTRAINT "lease_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenant" ADD CONSTRAINT "tenant_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lease_owner_id_idx" ON "lease" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "lease_property_id_idx" ON "lease" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "lease_tenant_id_idx" ON "lease" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "tenant_owner_id_idx" ON "tenant" USING btree ("owner_id");