CREATE TABLE "recurring_template" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"property_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"category_id" uuid NOT NULL,
	"amount_cents" bigint,
	"periodicity" text NOT NULL,
	"day_of_month" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"service_contract_id" uuid,
	"lease_id" uuid,
	"notes" text,
	"next_date" date NOT NULL,
	"paused" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "recurring_template_kind_check" CHECK ("recurring_template"."kind" in ('income', 'expense')),
	CONSTRAINT "recurring_template_periodicity_check" CHECK ("recurring_template"."periodicity" in ('monthly', 'bimonthly', 'quarterly', 'semiannual', 'annual')),
	CONSTRAINT "recurring_template_day_check" CHECK ("recurring_template"."day_of_month" between 1 and 31),
	CONSTRAINT "recurring_template_dates_check" CHECK ("recurring_template"."end_date" is null or "recurring_template"."end_date" >= "recurring_template"."start_date"),
	CONSTRAINT "recurring_template_one_contract_check" CHECK ("recurring_template"."service_contract_id" is null or "recurring_template"."lease_id" is null),
	CONSTRAINT "recurring_template_amount_check" CHECK ("recurring_template"."amount_cents" is null or "recurring_template"."amount_cents" > 0),
	CONSTRAINT "recurring_template_lease_check" CHECK (("recurring_template"."lease_id" is null and "recurring_template"."amount_cents" is not null) or ("recurring_template"."lease_id" is not null and "recurring_template"."amount_cents" is null and "recurring_template"."kind" = 'income' and "recurring_template"."periodicity" = 'monthly'))
);
--> statement-breakpoint
ALTER TABLE "recurring_template" ADD CONSTRAINT "recurring_template_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_template" ADD CONSTRAINT "recurring_template_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_template" ADD CONSTRAINT "recurring_template_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_template" ADD CONSTRAINT "recurring_template_service_contract_id_service_contract_id_fk" FOREIGN KEY ("service_contract_id") REFERENCES "public"."service_contract"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recurring_template" ADD CONSTRAINT "recurring_template_lease_id_lease_id_fk" FOREIGN KEY ("lease_id") REFERENCES "public"."lease"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "recurring_template_owner_id_idx" ON "recurring_template" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "recurring_template_property_id_idx" ON "recurring_template" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "recurring_template_category_id_idx" ON "recurring_template" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "recurring_template_service_contract_id_idx" ON "recurring_template" USING btree ("service_contract_id");--> statement-breakpoint
CREATE INDEX "recurring_template_lease_id_idx" ON "recurring_template" USING btree ("lease_id");