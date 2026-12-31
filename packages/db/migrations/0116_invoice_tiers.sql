ALTER TABLE "invoices" ADD COLUMN "tiers" jsonb;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_tiers_check" CHECK (jsonb_typeof("invoices"."tiers") = 'array');