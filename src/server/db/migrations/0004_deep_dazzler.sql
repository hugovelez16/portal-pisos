CREATE TABLE "rent_collection_line" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaction_id" uuid NOT NULL,
	"line_type" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"service_type" text,
	"source_expense_id" uuid,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "rent_collection_line_type_check" CHECK ("rent_collection_line"."line_type" in ('baseRent', 'passThrough')),
	CONSTRAINT "rent_collection_line_amount_check" CHECK ("rent_collection_line"."amount_cents" > 0),
	CONSTRAINT "rent_collection_line_shape_check" CHECK (("rent_collection_line"."line_type" = 'passThrough' and "rent_collection_line"."service_type" is not null) or ("rent_collection_line"."line_type" = 'baseRent' and "rent_collection_line"."service_type" is null and "rent_collection_line"."source_expense_id" is null))
);
--> statement-breakpoint
ALTER TABLE "transaction" ADD COLUMN "lease_id" uuid;--> statement-breakpoint
ALTER TABLE "rent_collection_line" ADD CONSTRAINT "rent_collection_line_transaction_id_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transaction"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rent_collection_line" ADD CONSTRAINT "rent_collection_line_source_expense_id_transaction_id_fk" FOREIGN KEY ("source_expense_id") REFERENCES "public"."transaction"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rent_collection_line_transaction_id_idx" ON "rent_collection_line" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "rent_collection_line_source_expense_id_idx" ON "rent_collection_line" USING btree ("source_expense_id");--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_lease_id_lease_id_fk" FOREIGN KEY ("lease_id") REFERENCES "public"."lease"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transaction_lease_id_idx" ON "transaction" USING btree ("lease_id");--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_lease_income_check" CHECK ("transaction"."lease_id" is null or "transaction"."kind" = 'income');