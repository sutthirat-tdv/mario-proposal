-- Proposed schema, not connected to the frontend demo. No passwords.
BEGIN;
CREATE SCHEMA IF NOT EXISTS authz;
CREATE TABLE IF NOT EXISTS authz.users (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 issuer text NOT NULL, subject text NOT NULL, display_name text,
 enabled boolean NOT NULL DEFAULT true, UNIQUE(issuer,subject)
);
CREATE TABLE IF NOT EXISTS authz.roles (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 code text NOT NULL UNIQUE, name text NOT NULL, enabled boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS authz.permissions (code text PRIMARY KEY, description text NOT NULL);
CREATE TABLE IF NOT EXISTS authz.user_roles (
 user_id bigint NOT NULL REFERENCES authz.users(id) ON DELETE CASCADE,
 role_id bigint NOT NULL REFERENCES authz.roles(id) ON DELETE RESTRICT,
 PRIMARY KEY(user_id,role_id)
);
CREATE INDEX IF NOT EXISTS user_roles_role_idx ON authz.user_roles(role_id);
CREATE TABLE IF NOT EXISTS authz.role_permissions (
 role_id bigint NOT NULL REFERENCES authz.roles(id) ON DELETE CASCADE,
 permission_code text NOT NULL REFERENCES authz.permissions(code) ON DELETE RESTRICT,
 PRIMARY KEY(role_id,permission_code)
);
CREATE TABLE IF NOT EXISTS authz.audit_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor_user_id bigint REFERENCES authz.users(id) ON DELETE RESTRICT,
 event_type text NOT NULL, target text, outcome text NOT NULL CHECK(outcome IN ('ALLOW','DENY','SUCCESS','FAILURE')),
 details jsonb NOT NULL DEFAULT '{}', occurred_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO authz.permissions VALUES
 ('map:read','View planner'),('route:calculate','Calculate routes'),('asset:read','View inventory'),('asset:write','Edit capacity'),('allocation:read','View allocations'),('path:reserve','Reserve path'),('path:rent','Rent or convert'),('path:release','Cancel or release'),('settings:read','View settings'),('settings:write','Change settings or reset'),('access:manage','Manage access') ON CONFLICT DO NOTHING;
COMMIT;
