CREATE TABLE "contact" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"role_id" uuid,
	"phone" text,
	"email" text,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "contact_phone_or_email_check" CHECK ("contact"."phone" is not null or "contact"."email" is not null)
);
--> statement-breakpoint
CREATE TABLE "contact_role" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text,
	"code" text,
	"name" text NOT NULL,
	"archived_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "contact_role_base_or_own_check" CHECK (("contact_role"."owner_id" is null) = ("contact_role"."code" is not null))
);
--> statement-breakpoint
CREATE TABLE "property_contact" (
	"contact_id" uuid NOT NULL,
	"property_id" uuid NOT NULL,
	"owner_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "property_contact_contact_id_property_id_pk" PRIMARY KEY("contact_id","property_id")
);
--> statement-breakpoint
ALTER TABLE "contact" ADD CONSTRAINT "contact_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact" ADD CONSTRAINT "contact_role_id_contact_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."contact_role"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_role" ADD CONSTRAINT "contact_role_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_contact" ADD CONSTRAINT "property_contact_contact_id_contact_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contact"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_contact" ADD CONSTRAINT "property_contact_property_id_property_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."property"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "property_contact" ADD CONSTRAINT "property_contact_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "contact_owner_id_idx" ON "contact" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "contact_role_id_idx" ON "contact" USING btree ("role_id");--> statement-breakpoint
CREATE INDEX "contact_role_owner_id_idx" ON "contact_role" USING btree ("owner_id");--> statement-breakpoint
CREATE UNIQUE INDEX "contact_role_code_uidx" ON "contact_role" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "contact_role_owner_name_uidx" ON "contact_role" USING btree ("owner_id",lower("name"));--> statement-breakpoint
CREATE INDEX "property_contact_property_id_idx" ON "property_contact" USING btree ("property_id");--> statement-breakpoint
CREATE INDEX "property_contact_owner_id_idx" ON "property_contact" USING btree ("owner_id");--> statement-breakpoint
-- R-CON-25: lista base de roles de contacto. Idempotente: el indice unico por codigo evita duplicados.
INSERT INTO "contact_role" ("code", "name") VALUES
	('plumber', 'Fontanero'),
	('electrician', 'Electricista'),
	('propertyManager', 'Administrador de fincas'),
	('agency', 'Gestoría'),
	('insurance', 'Seguro'),
	('other', 'Otros')
ON CONFLICT ("code") DO NOTHING;
