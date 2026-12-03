-- Apply after db/rbac.sql. Proposed schema only, not wired to the POC.
BEGIN;
ALTER TABLE authz.users ADD COLUMN IF NOT EXISTS global_scope boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS authz.provinces (
 code text PRIMARY KEY, name text NOT NULL UNIQUE
);
INSERT INTO authz.provinces(code,name) VALUES ('10','Bangkok'),('50','Chiang Mai'),('40','Khon Kaen'),('83','Phuket') ON CONFLICT DO NOTHING;
CREATE TABLE IF NOT EXISTS authz.user_province_scopes (
 user_id bigint NOT NULL REFERENCES authz.users(id) ON DELETE CASCADE,
 province_code text NOT NULL REFERENCES authz.provinces(code) ON DELETE RESTRICT,
 PRIMARY KEY(user_id,province_code)
);
CREATE INDEX IF NOT EXISTS user_province_scopes_province_idx ON authz.user_province_scopes(province_code);
COMMIT;
-- Demo nodes have a province label. Production should use authoritative province codes
-- and derive all crossed provinces from geometry, not merely endpoint labels.
-- Enforce RBAC + all resource province attributes on the backend for every operation.
