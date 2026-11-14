ALTER TABLE "lease" DROP COLUMN "signed_contract_url";--> statement-breakpoint
ALTER TABLE "property" DROP COLUMN "deed_url";--> statement-breakpoint
ALTER TABLE "service_contract" DROP COLUMN "document_url";--> statement-breakpoint
ALTER TABLE "tenant" DROP COLUMN "id_document_url";--> statement-breakpoint
ALTER TABLE "transaction" DROP COLUMN "receipt_url";