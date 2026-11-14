ALTER TABLE "lease" ADD COLUMN "links" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "property" ADD COLUMN "links" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "service_contract" ADD COLUMN "links" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "tenant" ADD COLUMN "links" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "transaction" ADD COLUMN "links" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
-- R-ENL-07: cada URL actual no vacia pasa a un enlace con nombre por defecto.
UPDATE "property" SET "links" = jsonb_build_array(jsonb_build_object('name', 'Escritura', 'url', "deed_url")) WHERE "deed_url" IS NOT NULL AND btrim("deed_url") <> '';--> statement-breakpoint
UPDATE "transaction" SET "links" = jsonb_build_array(jsonb_build_object('name', 'Justificante', 'url', "receipt_url")) WHERE "receipt_url" IS NOT NULL AND btrim("receipt_url") <> '';--> statement-breakpoint
UPDATE "service_contract" SET "links" = jsonb_build_array(jsonb_build_object('name', 'Documento', 'url', "document_url")) WHERE "document_url" IS NOT NULL AND btrim("document_url") <> '';--> statement-breakpoint
UPDATE "tenant" SET "links" = jsonb_build_array(jsonb_build_object('name', 'Documento de identidad', 'url', "id_document_url")) WHERE "id_document_url" IS NOT NULL AND btrim("id_document_url") <> '';--> statement-breakpoint
UPDATE "lease" SET "links" = jsonb_build_array(jsonb_build_object('name', 'Contrato firmado', 'url', "signed_contract_url")) WHERE "signed_contract_url" IS NOT NULL AND btrim("signed_contract_url") <> '';
