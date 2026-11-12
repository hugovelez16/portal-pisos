CREATE TABLE "category" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text,
	"code" text,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"archived_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "category_kind_check" CHECK ("category"."kind" in ('income', 'expense')),
	CONSTRAINT "category_base_or_own_check" CHECK (("category"."owner_id" is null) = ("category"."code" is not null))
);
--> statement-breakpoint
CREATE TABLE "transaction" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"property_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"date" date NOT NULL,
	"amount_cents" bigint NOT NULL,
	"category_id" uuid NOT NULL,
	"receipt_url" text,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "transaction_kind_check" CHECK ("transaction"."kind" in ('income', 'expense')),
	CONSTRAINT "transaction_amount_check" CHECK ("transaction"."amount_cents" > 0)
);
--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction" ADD CONSTRAINT "transaction_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") on delete no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "category_owner_id_idx" ON "category" USING btree ("owner_id");--> statement-breakpoint
CREATE UNIQUE INDEX "category_code_uidx" ON "category" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "category_owner_name_uidx" ON "category" USING btree ("owner_id",lower("name"));--> statement-breakpoint
CREATE INDEX "transaction_owner_date_idx" ON "transaction" USING btree ("owner_id","date");--> statement-breakpoint
CREATE INDEX "transaction_property_id_idx" ON "transaction" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "transaction_category_id_idx" ON "transaction" USING btree ("category_id");--> statement-breakpoint
-- R-MOV-22: lista base de categorias. Idempotente: el indice unico por codigo evita duplicados.
INSERT INTO "category" ("code", "name", "kind") VALUES
	('electricity', 'Luz', 'expense'),
	('water', 'Agua', 'expense'),
	('gas', 'Gas', 'expense'),
	('community', 'Comunidad', 'expense'),
	('insurance', 'Seguro', 'expense'),
	('propertyTax', 'IBI', 'expense'),
	('mortgage', 'Hipoteca', 'expense'),
	('repairs', 'Reparaciones', 'expense'),
	('cleaning', 'Limpieza', 'expense'),
	('butane', 'Butano', 'expense'),
	('other', 'Otros', 'expense'),
	('rent', 'Alquiler', 'income'),
	('passThrough', 'Suministros repercutidos', 'income'),
	('deposit', 'Fianza', 'income'),
	('otherIncome', 'Otros ingresos', 'income')
ON CONFLICT ("code") DO NOTHING;
