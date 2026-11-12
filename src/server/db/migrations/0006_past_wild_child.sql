CREATE TABLE "service_contract" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"property_id" uuid NOT NULL,
	"service_type" text NOT NULL,
	"provider" text NOT NULL,
	"contract_number" text,
	"holder" text NOT NULL,
	"tenant_id" uuid,
	"holder_name" text,
	"contact_id" uuid,
	"reference_amount_cents" bigint,
	"periodicity" text,
	"start_date" date,
	"end_date" date,
	"renewal_date" date,
	"document_url" text,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "service_contract_type_check" CHECK ("service_contract"."service_type" in ('water', 'electricity', 'gas', 'tv', 'internet', 'insurance', 'community', 'other')),
	CONSTRAINT "service_contract_holder_check" CHECK ("service_contract"."holder" in ('owner', 'tenant', 'other')),
	CONSTRAINT "service_contract_tenant_check" CHECK (("service_contract"."holder" = 'tenant') = ("service_contract"."tenant_id" is not null)),
	CONSTRAINT "service_contract_holder_name_check" CHECK (("service_contract"."holder" = 'other') = ("service_contract"."holder_name" is not null)),
	CONSTRAINT "service_contract_amount_check" CHECK ("service_contract"."reference_amount_cents" is null or "service_contract"."reference_amount_cents" > 0),
	CONSTRAINT "service_contract_periodicity_check" CHECK ("service_contract"."periodicity" is null or "service_contract"."periodicity" in ('monthly', 'bimonthly', 'quarterly', 'semiannual', 'annual')),
	CONSTRAINT "service_contract_dates_check" CHECK ("service_contract"."start_date" is null or "service_contract"."end_date" is null or "service_contract"."end_date" >= "service_contract"."start_date")
);
--> statement-breakpoint
ALTER TABLE "transaction" ADD COLUMN "service_contract_id" uuid;--> statement-breakpoint
ALTER TABLE "service_contract" ADD CONSTRAINT "service_contract_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_contract" ADD CONSTRAINT "service_contract_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_contract" ADD CONSTRAINT "service_contract_tenant_id_tenant_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenant"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_contract" ADD CONSTRAINT "service_contract_contact_id_contact_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contact"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "service_contract_owner_id_idx" ON "service_contract" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "service_contract_property_id_idx" ON "service_contract" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "service_contract_tenant_id_idx" ON "service_contract" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "service_contract_contact_id_idx" ON "service_contract" USING btree ("contact_id");--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_service_contract_id_service_contract_id_fk" FOREIGN KEY ("service_contract_id") REFERENCES "public"."service_contract"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transaction_service_contract_id_idx" ON "transaction" USING btree ("service_contract_id");--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_one_contract_check" CHECK ("transaction"."service_contract_id" is null or "transaction"."lease_id" is null);