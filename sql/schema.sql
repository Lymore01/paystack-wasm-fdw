-- Paystack Wasm Foreign Data Wrapper for PostgreSQL / Supabase Wrappers
-- Version: 0.1.0
--
-- Run this script against a PostgreSQL database where the Wrappers extension is
-- installed (for example the Supabase `supabase/postgres` Docker image). Replace
-- the package URL/checksum and API credentials before relying on it in production.

create schema if not exists extensions;

create extension if not exists wrappers with schema extensions;

create foreign data wrapper wasm_wrapper
  handler wasm_fdw_handler
  validator wasm_fdw_validator;

-- Optional secrets setup with Supabase Vault (recommended for production):
--
--   create extension if not exists supabase_vault with schema vault;
--   select vault.create_secret(
--     'sk_live_your_paystack_secret_key',
--     'paystack_api_key',
--     'Paystack API key for the Wasm FDW'
--   ) as api_key_id;
--
-- Copy the UUID returned by vault.create_secret into `api_key_id` below.
create server paystack_server
  foreign data wrapper wasm_wrapper
  options (
    -- Serve paystack_settlements_fdw.wasm from an HTTP(S) endpoint reachable by
    -- PostgreSQL. Replace with your release URL or local dev server URL.
    fdw_package_url 'http://host.docker.internal:8000/paystack_settlements_fdw.wasm?v=cbc921a31b84a91ce8f2ab53339fa402c0627a6973a9d9e91c90453a6fe845d8
',
    fdw_package_name 'lymore01:paystack-wasm-fdw',
    fdw_package_version '0.1.0',
    fdw_package_checksum 'cbc921a31b84a91ce8f2ab53339fa402c0627a6973a9d9e91c90453a6fe845d8',
    api_url 'https://api.paystack.co',
    -- Option A (recommended): Supabase Vault secret UUID.
    -- api_key_id 'REPLACE_WITH_VAULT_SECRET_ID'
    -- Option B (local/plain PostgreSQL): comment out `api_key_id` above and
    -- uncomment the line below instead.
    api_key 'REPLACE_WITH_YOUR_PAYSTACK_SECRET_KEY'
  );

create schema if not exists paystack;

-- ---------------------------------------------------------------------------
-- Settlements (`GET /settlement`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.settlements (
  id bigint,
  domain text,
  status text,
  currency text,
  total_amount bigint,
  effective_amount bigint,
  total_fees bigint,
  total_processed bigint,
  subaccount text,
  subaccount_code text,
  settlement_date timestamp,
  created_at timestamp,
  integration bigint,
  deductions bigint,
  settled_by text,
  updated_at timestamp,
  attrs jsonb,
  raw_data jsonb
)
server paystack_server
options (
  resource 'settlements',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Settlement transactions (`GET /settlement/:id/transactions`) - read-only
-- Requires `WHERE settlement_id = <id>`.
-- ---------------------------------------------------------------------------
create foreign table paystack.settlement_transactions (
  id bigint,
  settlement_id bigint,
  reference text,
  amount bigint,
  currency text,
  status text,
  created_at timestamp,
  domain text,
  channel text,
  gateway_response text,
  paid_at timestamp,
  fees bigint,
  customer_id bigint,
  customer_email text,
  customer_code text,
  authorization_code text,
  subaccount_code text,
  metadata jsonb,
  attrs jsonb
)
server paystack_server
options (
  resource 'settlement_transactions',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Transactions (`GET /transaction`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.transactions (
  id bigint,
  domain text,
  status text,
  reference text,
  amount bigint,
  currency text,
  channel text,
  gateway_response text,
  message text,
  paid_at timestamp,
  created_at timestamp,
  fees bigint,
  requested_amount bigint,
  customer_id bigint,
  customer_email text,
  customer_code text,
  authorization_code text,
  bin text,
  last4 text,
  card_type text,
  bank text,
  brand text,
  exp_month text,
  exp_year text,
  plan_code text,
  subaccount_code text,
  order_id bigint,
  ip_address text,
  metadata jsonb,
  attrs jsonb
)
server paystack_server
options (
  resource 'transactions',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Customers (`GET /customer`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.customers (
  id bigint,
  integration bigint,
  domain text,
  first_name text,
  last_name text,
  email text,
  phone text,
  customer_code text,
  risk_action text,
  metadata jsonb,
  identified boolean,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'customers',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Subaccounts (`GET /subaccount`, `POST /subaccount`, `PUT /subaccount/:id`)
-- INSERT and UPDATE are supported. `rowid_column` is required by the Wasm host
-- for modifications. `bank_code` is a write-only input: on INSERT it is sent as
-- Paystack `settlement_bank`; on UPDATE it is sent as `bank_code`.
-- ---------------------------------------------------------------------------
create foreign table paystack.subaccounts (
  id bigint,
  integration bigint,
  domain text,
  subaccount_code text,
  business_name text,
  description text,
  primary_contact_name text,
  primary_contact_email text,
  primary_contact_phone text,
  percentage_charge double precision,
  settlement_bank text,
  bank_id bigint,
  bank_code text,
  account_number text,
  account_name text,
  currency text,
  active boolean,
  is_verified boolean,
  settlement_schedule text,
  product text,
  metadata jsonb,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'subaccounts',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Plans (`GET /plan`, `POST /plan`, `PUT /plan/:id`)
-- INSERT and UPDATE are supported. `update_existing_subscriptions` is a
-- write-only boolean used by UPDATE; reads return NULL for it.
-- ---------------------------------------------------------------------------
create foreign table paystack.plans (
  id bigint,
  integration bigint,
  domain text,
  name text,
  plan_code text,
  description text,
  amount bigint,
  interval text,
  status text,
  currency text,
  send_invoices boolean,
  send_sms boolean,
  hosted_page boolean,
  hosted_page_url text,
  hosted_page_summary text,
  invoice_limit bigint,
  subscriptions jsonb,
  created_at timestamp,
  updated_at timestamp,
  update_existing_subscriptions boolean,
  attrs jsonb
)
server paystack_server
options (
  resource 'plans',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Subscriptions (`GET /subscription`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.subscriptions (
  id bigint,
  integration bigint,
  domain text,
  subscription_code text,
  status text,
  quantity bigint,
  amount bigint,
  currency text,
  customer_id bigint,
  customer_code text,
  customer_email text,
  plan_id bigint,
  plan_code text,
  plan_name text,
  authorization_code text,
  start timestamp,
  next_payment_date timestamp,
  open_invoice text,
  email_token text,
  cron_expression text,
  easy_cron_id text,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'subscriptions',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Refunds (`GET /refund`, `POST /refund`)
-- INSERT is supported; UPDATE is rejected because Paystack has no refund update
-- endpoint. `rowid_column` is still required by the Wasm host for modifies.
-- ---------------------------------------------------------------------------
create foreign table paystack.refunds (
  id bigint,
  integration bigint,
  domain text,
  transaction bigint,
  dispute bigint,
  settlement text,
  amount bigint,
  deducted_amount bigint,
  currency text,
  channel text,
  fully_deducted boolean,
  refunded_by text,
  refunded_at timestamp,
  expected_at timestamp,
  customer_note text,
  merchant_note text,
  status text,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'refunds',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Disputes (`GET /dispute`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.disputes (
  id bigint,
  refund_amount bigint,
  currency text,
  status text,
  resolution text,
  domain text,
  transaction_id bigint,
  transaction_reference text,
  category text,
  customer_id bigint,
  customer_email text,
  customer_code text,
  bin text,
  last4 text,
  due_at timestamp,
  resolved_at timestamp,
  evidence jsonb,
  attachments jsonb,
  note text,
  history jsonb,
  messages jsonb,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'disputes',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Transfers (`GET /transfer`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.transfers (
  id bigint,
  integration bigint,
  domain text,
  amount bigint,
  currency text,
  source text,
  source_details jsonb,
  reason text,
  status text,
  transfer_code text,
  reference text,
  recipient_id bigint,
  recipient_code text,
  recipient_name text,
  recipient_type text,
  recipient_details jsonb,
  failures jsonb,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'transfers',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Transfer recipients (`GET /transferrecipient`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.transfer_recipients (
  id bigint,
  integration bigint,
  domain text,
  type text,
  currency text,
  name text,
  description text,
  recipient_code text,
  active boolean,
  details jsonb,
  account_number text,
  account_name text,
  bank_code text,
  bank_name text,
  metadata jsonb,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'transfer_recipients',
  rowid_column 'id'
);
