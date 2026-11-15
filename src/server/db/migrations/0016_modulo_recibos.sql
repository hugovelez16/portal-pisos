-- R-MOD-04: un modulo nuevo entra oculto; el admin lo publica cambiando su estado.
INSERT INTO "module" ("code", "name", "description", "status", "pricing", "sort_order")
VALUES ('recibos', 'Recibos', 'Genera justificantes de cobro para entregar al inquilino.', 'hidden', 'free', 10)
ON CONFLICT ("code") DO NOTHING;
