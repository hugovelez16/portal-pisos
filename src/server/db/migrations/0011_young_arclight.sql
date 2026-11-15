CREATE TABLE "lease_tenant" (
	"lease_id" uuid NOT NULL,
	"tenant_id" uuid NOT NULL,
	"owner_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "lease_tenant_lease_id_tenant_id_pk" PRIMARY KEY("lease_id","tenant_id")
);
--> statement-breakpoint
ALTER TABLE "lease" DROP CONSTRAINT "lease_tenant_id_tenant_id_fk";
--> statement-breakpoint
DROP INDEX "lease_tenant_id_idx";--> statement-breakpoint
ALTER TABLE "lease_tenant" ADD CONSTRAINT "lease_tenant_lease_id_lease_id_fk" FOREIGN KEY ("lease_id") REFERENCES "public"."lease"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lease_tenant" ADD CONSTRAINT "lease_tenant_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lease_tenant" ADD CONSTRAINT "lease_tenant_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lease_tenant_tenant_id_idx" ON "lease_tenant" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "lease_tenant_owner_id_idx" ON "lease_tenant" USING btree ("owner_id");--> statement-breakpoint
INSERT INTO "lease_tenant" ("lease_id", "tenant_id", "owner_id") SELECT "id", "tenant_id", "owner_id" FROM "lease";--> statement-breakpoint
ALTER TABLE "lease" DROP COLUMN "tenant_id";