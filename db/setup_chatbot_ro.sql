-- setup_chatbot_ro.sql
-- Read-only database access for the chatbot's MCP Toolbox server (tools.yaml).
--
-- Creates: 1. login role chatbot_ro
--          2. schema chatbot with the helper functions num(), dt() and arr()
--          3. SELECT on only the tables and columns that tools.yaml reads
--
-- Run it with psql, as a superuser (postgres), on the application database, AFTER the backend
-- has started once (the backend creates the tables). It is safe to run again: run it after
-- changing the password, after a tool starts using a new table, or if a tool reports
-- "permission denied".
--
-- The password is not in this file. It is read from CHATBOT_PG_PASSWORD, or pass it with
--   psql -v chatbot_password=...

\set ON_ERROR_STOP on

\if :{?chatbot_password}
\else
  \set chatbot_password `printf %s "$CHATBOT_PG_PASSWORD"`
\endif

SELECT length(:'chatbot_password') >= 16 AS password_ok \gset
\if :password_ok
\else
  \warn 'CHATBOT_PG_PASSWORD is not set or is shorter than 16 characters. Nothing was changed.'
  DO $$ BEGIN RAISE EXCEPTION 'stopped: password missing'; END $$;
\endif

BEGIN;
SET LOCAL client_min_messages = warning;

-- ===================== 1. ROLE =====================
SELECT 'CREATE ROLE chatbot_ro'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chatbot_ro') \gexec

SET LOCAL log_statement = 'none';               -- keep the password out of the server log
SET LOCAL log_min_duration_statement = -1;
ALTER ROLE chatbot_ro WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS
  CONNECTION LIMIT 20 PASSWORD :'chatbot_password';

-- Second line of defence. The real protection is that only SELECT is granted below.
ALTER ROLE chatbot_ro SET default_transaction_read_only = on;
ALTER ROLE chatbot_ro SET statement_timeout = '10s';   -- the backend gives up on a tool after 15s
ALTER ROLE chatbot_ro SET idle_in_transaction_session_timeout = '30s';
ALTER ROLE chatbot_ro SET timezone = 'Asia/Kolkata';   -- "today" and times shown are Indian time

SELECT format('GRANT CONNECT ON DATABASE %I TO chatbot_ro', current_database()) \gexec

-- ===================== 2. HELPER FUNCTIONS =====================
-- The app stores many numbers, dates and lists as text. These turn them into real types and
-- never raise an error, so one badly typed row cannot break a whole answer.
CREATE SCHEMA IF NOT EXISTS chatbot;

DROP FUNCTION IF EXISTS chatbot.num(text), chatbot.num(numeric), chatbot.dt(text), chatbot.arr(text);

-- '1,25,000.50' or '₹ 500' -> number. Empty or not a number -> NULL.
CREATE FUNCTION chatbot.num(value text) RETURNS numeric
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT CASE WHEN v ~ '^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d{1,2})?$' THEN v::numeric END
  FROM (SELECT regexp_replace(value, '[,₹[:space:]]', '', 'g') AS v) x
$$;

-- For columns that are already numeric.
CREATE FUNCTION chatbot.num(value numeric) RETURNS numeric
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$ SELECT value $$;

-- Text -> date. Reads 2026-12-28, 28-12-2026, 28/12/2026 and ISO timestamps. A timestamp with a
-- time zone becomes the Indian date: 2026-12-27T18:30:00.000Z is 28 Dec 2026.
CREATE FUNCTION chatbot.dt(value text) RETURNS date
LANGUAGE plpgsql STABLE PARALLEL RESTRICTED AS $$
DECLARE
  v text := btrim(value, E' "\t\r\n');
BEGIN
  IF v ~ '^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$' THEN
    RETURN (v::timestamptz AT TIME ZONE 'Asia/Kolkata')::date;
  ELSIF v ~ '^\d{4}-\d{2}-\d{2}([T ].*)?$' THEN
    RETURN left(v, 10)::date;
  ELSIF v ~ '^\d{1,2}[-/.]\d{1,2}[-/.]\d{4}$' THEN
    RETURN to_date(translate(v, '/.', '--'), 'DD-MM-YYYY');
  END IF;
  RETURN NULL;                                  -- '', 'Invalid date', 'null', ...
EXCEPTION WHEN data_exception THEN
  RETURN NULL;                                  -- right shape, impossible date (31-02-2026)
END
$$;

-- JSON text -> JSON array. Empty, invalid or not an array -> [].
CREATE FUNCTION chatbot.arr(value text) RETURNS jsonb
LANGUAGE plpgsql IMMUTABLE PARALLEL RESTRICTED AS $$
DECLARE
  j jsonb;
BEGIN
  j := value::jsonb;
  IF jsonb_typeof(j) = 'string' THEN            -- an array that was saved as a JSON string
    j := (j #>> '{}')::jsonb;
  END IF;
  RETURN CASE WHEN jsonb_typeof(j) = 'array' THEN j ELSE '[]'::jsonb END;
EXCEPTION WHEN data_exception THEN
  RETURN '[]'::jsonb;
END
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA chatbot FROM PUBLIC;
REVOKE ALL ON SCHEMA chatbot FROM PUBLIC, chatbot_ro;
GRANT USAGE ON SCHEMA chatbot TO chatbot_ro;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA chatbot TO chatbot_ro;

-- ===================== 3. TABLE ACCESS =====================
-- Start clean, so access that is no longer listed here is removed.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM chatbot_ro;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM chatbot_ro;
GRANT USAGE ON SCHEMA public TO chatbot_ro;

GRANT SELECT ON
  -- orders and production
  order_confirmation, production_machine_part, production_machine_boughtout,
  production_machine_history, assembly_machine_main, assembly_machine_section, assembly_machine_sub,
  -- engineering and inventory
  machines, parts, process, part_machine, part_process, part_process_vendor,
  bought_out, bought_out_machine, bought_out_supplier, attachment,
  main_assembly, main_assembly_detail, section_assembly, section_assembly_detail,
  sub_assembly, sub_assembly_detail, sub_assembly_machines, machine_sub_assembly,
  -- sales
  enquiries, machine_quotation, spares_quotation,
  -- purchase
  vendorprocess, vendor_quotation, supplier_quotation, purchase_order, delivery_challan,
  vendor_process_invoices,
  -- finance
  finance_transaction, finance_category, finance_budget_cap, invoice, vendor_payments, supplier_payments,
  -- hr and admin
  attendance, leave_request, roles, custom_dashboards
TO chatbot_ro;

-- Only some columns of these four. Not granted: password, salary, personal and insurance details
-- and notification token of users; bank account, bank name and IFSC of vendors, suppliers and customers.
GRANT SELECT (id, is_active, created_at, updated_at, emp_name, emp_code, role_id, category)
  ON users TO chatbot_ro;

GRANT SELECT (id, is_active, created_at, updated_at, vendor_name, vendor_address1, vendor_address2,
              vendor_city, vendor_state, vendor_pincode, vendor_gst, vendor_mobile_no1,
              vendor_mobile_no2, vendor_location, pending_payment)
  ON vendors TO chatbot_ro;

GRANT SELECT (id, is_active, created_at, updated_at, supplier_name, supplier_code, supplier_address1,
              supplier_address2, supplier_city, supplier_state, supplier_pincode, supplier_gst,
              supplier_mobile_no1, supplier_mobile_no2, supplier_location, pending_payment)
  ON suppliers TO chatbot_ro;

GRANT SELECT (id, is_active, created_at, updated_at, customer_name, customer_address1,
              customer_address2, customer_city, customer_state, customer_pincode, customer_gst,
              customer_mobile_no1, customer_mobile_no2, is_machine, is_spares, is_spm)
  ON customers TO chatbot_ro;

COMMIT;

-- ===================== CHECK =====================
-- can_* must be t, cannot_* must be t
SELECT has_table_privilege('chatbot_ro', 'order_confirmation', 'SELECT')          AS can_read_orders,
       has_column_privilege('chatbot_ro', 'users', 'emp_name', 'SELECT')          AS can_read_names,
       NOT has_column_privilege('chatbot_ro', 'users', 'password', 'SELECT')      AS cannot_read_passwords,
       NOT has_column_privilege('chatbot_ro', 'vendors', 'vendor_account_no', 'SELECT') AS cannot_read_bank,
       NOT has_table_privilege('chatbot_ro', 'order_confirmation', 'INSERT, UPDATE, DELETE') AS cannot_write;
