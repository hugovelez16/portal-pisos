CREATE TABLE "receipt" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"number" integer NOT NULL,
	"issue_date" date NOT NULL,
	"period" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"concept" text NOT NULL,
	"payer_names" text NOT NULL,
	"payer_ids" text,
	"issuer_name" text NOT NULL,
	"issuer_id" text NOT NULL,
	"issuer_address" text NOT NULL,
	"property_address" text NOT NULL,
	"transaction_id" uuid,
	"voided_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "receipt_amount_check" CHECK ("receipt"."amount_cents" > 0)
);
--> statement-breakpoint
CREATE TABLE "receipt_issuer" (
	"owner_id" text PRIMARY KEY NOT NULL,
	"issuer_name" text DEFAULT '' NOT NULL,
	"issuer_id" text DEFAULT '' NOT NULL,
	"issuer_address" text DEFAULT '' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "receipt" ADD CONSTRAINT "receipt_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt" ADD CONSTRAINT "receipt_transaction_id_transaction_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transaction"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt_issuer" ADD CONSTRAINT "receipt_issuer_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "receipt_owner_number_uidx" ON "receipt" USING btree ("owner_id","number");--> statement-breakpoint
CREATE INDEX "receipt_transaction_id_idx" ON "receipt" USING btree ("transaction_id");