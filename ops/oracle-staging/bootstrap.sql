-- Executed against the dedicated suite_staging cluster before application migrations.
\set ON_ERROR_STOP on
SELECT current_database() = 'suite_staging' AS is_staging \gset
\if :is_staging
\else
  SELECT 'expected suite_staging'::integer;
\endif
\getenv owner_password STAGING_OWNER_PASSWORD
\getenv runtime_password STAGING_RUNTIME_PASSWORD
\getenv auth_password STAGING_AUTH_PASSWORD
BEGIN;
SELECT format('CREATE ROLE business_suite_owner LOGIN PASSWORD %L', :'owner_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'business_suite_owner') \gexec
SELECT format('CREATE ROLE business_suite_runtime LOGIN NOINHERIT CONNECTION LIMIT 10 PASSWORD %L', :'runtime_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'business_suite_runtime') \gexec
SELECT format('CREATE ROLE suite_auth LOGIN PASSWORD %L', :'auth_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'suite_auth') \gexec
REVOKE ALL ON DATABASE suite_staging, postgres, template1 FROM PUBLIC;
GRANT CONNECT ON DATABASE suite_staging TO business_suite_owner, business_suite_runtime;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO business_suite_owner;
GRANT USAGE ON SCHEMA public TO business_suite_runtime;
ALTER ROLE business_suite_runtime SET statement_timeout = '10s';
COMMIT;
SELECT 'CREATE DATABASE identity_staging OWNER suite_auth'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'identity_staging') \gexec
REVOKE ALL ON DATABASE identity_staging FROM PUBLIC;
\connect identity_staging
CREATE SCHEMA IF NOT EXISTS auth AUTHORIZATION suite_auth;
ALTER ROLE suite_auth IN DATABASE identity_staging SET search_path = auth, public;
