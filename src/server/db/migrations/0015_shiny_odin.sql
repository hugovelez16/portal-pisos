CREATE TABLE "module" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"status" text DEFAULT 'hidden' NOT NULL,
	"pricing" text DEFAULT 'free' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "module_status_check" CHECK ("module"."status" in ('available', 'beta', 'hidden', 'disabled')),
	CONSTRAINT "module_pricing_check" CHECK ("module"."pricing" = 'free')
);
--> statement-breakpoint
CREATE TABLE "user_module" (
	"owner_id" text NOT NULL,
	"module_code" text NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"beta_granted" boolean DEFAULT false NOT NULL,
	"enabled_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_module_owner_id_module_code_pk" PRIMARY KEY("owner_id","module_code")
);
--> statement-breakpoint
ALTER TABLE "user_module" ADD CONSTRAINT "user_module_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_module" ADD CONSTRAINT "user_module_module_code_module_code_fk" FOREIGN KEY ("module_code") REFERENCES "public"."module"("code") ON DELETE cascade ON UPDATE cascade;