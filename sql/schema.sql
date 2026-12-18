-- Paystack Wasm Foreign Data Wrapper for PostgreSQL / Supabase Wrappers
-- Version: 0.1.0
--
-- Run this script against a PostgreSQL database where the Wrappers extension is
-- installed (for example the Supabase `supabase/postgres` Docker image). The
-- Wasm package is downloaded from the public GitHub release pinned below; only
-- the Paystack API credential needs to be set before use.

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
    -- Tagged Wasm asset from
    -- https://github.com/Lymore01/paystack-wasm-fdw/releases.
    -- For local development, see README "Building from source (contributors)".
    fdw_package_url 'https://github.com/Lymore01/paystack-wasm-fdw/releases/download/v0.1.0/paystack_settlements_fdw.wasm',
    fdw_package_name 'lymore01:paystack-wasm-fdw',
    fdw_package_version '0.1.0',
    fdw_package_checksum '0183bc0d3f693cb7770e933b11459827b319ec335cf6f7026de8010facf393e4',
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

-- ---------------------------------------------------------------------------
-- Balances (`GET /balance`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.balances (
  currency text,
  balance bigint,
  attrs jsonb
)
server paystack_server
options (
  resource 'balances',
  rowid_column 'currency'
);

-- ---------------------------------------------------------------------------
-- Balance ledger (`GET /balance/ledger`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.balance_ledger (
  integration bigint,
  domain text,
  balance bigint,
  currency text,
  difference bigint,
  reason text,
  reference text,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'balance_ledger',
  rowid_column 'reference'
);

-- ---------------------------------------------------------------------------
-- Transaction totals (`GET /transaction/totals`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.transaction_totals (
  total_transactions bigint,
  unique_customers bigint,
  total_volume bigint,
  total_fees bigint,
  pending_transfers bigint,
  pending_transfers_amount bigint,
  successful_transactions bigint,
  successful_transactions_amount bigint,
  failed_transactions bigint,
  failed_transactions_amount bigint,
  attrs jsonb
)
server paystack_server
options (
  resource 'transaction_totals',
  rowid_column 'total_transactions'
);

-- ---------------------------------------------------------------------------
-- Transaction details (`GET /transaction/:id`) - read-only
-- Requires `WHERE id = <id>`.
-- ---------------------------------------------------------------------------
create foreign table paystack.transaction_details (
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
  resource 'transaction_details',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Transaction splits (`GET /split`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.splits (
  id bigint,
  name text,
  type text,
  currency text,
  integration bigint,
  domain text,
  split_code text,
  active boolean,
  bearer_type text,
  bearer_subaccount text,
  is_dynamic boolean,
  subaccounts jsonb,
  total_subaccounts bigint,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'splits',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Payment requests / invoices (`GET /paymentrequest`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.payment_requests (
  id bigint,
  domain text,
  amount bigint,
  currency text,
  due_date timestamp,
  has_invoice boolean,
  invoice_number text,
  description text,
  line_items jsonb,
  tax jsonb,
  request_code text,
  status text,
  paid boolean,
  paid_at timestamp,
  customer_id bigint,
  customer_email text,
  metadata jsonb,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'payment_requests',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Dedicated accounts (`GET /dedicated_account`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.dedicated_accounts (
  id bigint,
  customer_id bigint,
  customer_email text,
  customer_code text,
  account_name text,
  account_number text,
  bank_name text,
  bank_id bigint,
  bank_slug text,
  bank_code text,
  active boolean,
  assigned boolean,
  currency text,
  assignment jsonb,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'dedicated_accounts',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Banks (`GET /bank`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.banks (
  id bigint,
  name text,
  slug text,
  code text,
  longcode text,
  gateway text,
  pay_with_bank boolean,
  active boolean,
  is_deleted boolean,
  country text,
  currency text,
  type text,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'banks',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Countries (`GET /country`) - read-only
-- ---------------------------------------------------------------------------
create foreign table paystack.countries (
  id bigint,
  name text,
  iso_code text,
  default_currency_code text,
  integration_defaults jsonb,
  relationships jsonb,
  attrs jsonb
)
server paystack_server
options (
  resource 'countries',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Bank resolutions (`GET /bank/resolve`)
-- Requires equality predicates on both account_number and bank_code.
-- ---------------------------------------------------------------------------
create foreign table paystack.bank_resolutions (
  account_number text,
  bank_code text,
  account_name text,
  attrs jsonb
)
server paystack_server
options (
  resource 'bank_resolutions',
  rowid_column 'account_number'
);

-- ---------------------------------------------------------------------------
-- Bank validations (`POST /bank/validate`)
-- A targeted lookup; requires equality predicates on all required inputs.
-- ---------------------------------------------------------------------------
create foreign table paystack.bank_validations (
  account_name text,
  account_number text,
  account_type text,
  bank_code text,
  country_code text,
  document_type text,
  document_number text,
  account_accepts_debits boolean,
  account_accepts_credits boolean,
  account_holder_match boolean,
  account_open_for_more_than_three_months boolean,
  account_open boolean,
  verified boolean,
  verification_message text,
  attrs jsonb
)
server paystack_server
options (
  resource 'bank_validations',
  rowid_column 'account_number'
);

-- ---------------------------------------------------------------------------
-- Card BIN lookups (`GET /decision/bin/:bin`) - read-only
-- Requires `WHERE bin = <first 6 digits>`.
-- ---------------------------------------------------------------------------
create foreign table paystack.card_bins (
  bin text,
  brand text,
  sub_brand text,
  country_code text,
  country_name text,
  card_type text,
  bank text,
  linked_bank_id bigint,
  attrs jsonb
)
server paystack_server
options (
  resource 'card_bins',
  rowid_column 'bin'
);

-- ---------------------------------------------------------------------------
-- Split details (`GET /split/:id`) - read-only
-- Requires `WHERE id = <id>`.
-- ---------------------------------------------------------------------------
create foreign table paystack.split_details (
  id bigint,
  name text,
  type text,
  currency text,
  integration bigint,
  domain text,
  split_code text,
  active boolean,
  bearer_type text,
  bearer_subaccount text,
  is_dynamic boolean,
  subaccounts jsonb,
  total_subaccounts bigint,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'split_details',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Payment request details (`GET /paymentrequest/:id`) - read-only
-- Requires `WHERE id = <id>`.
-- ---------------------------------------------------------------------------
create foreign table paystack.payment_request_details (
  id bigint,
  domain text,
  amount bigint,
  currency text,
  due_date timestamp,
  has_invoice boolean,
  invoice_number text,
  description text,
  line_items jsonb,
  tax jsonb,
  request_code text,
  status text,
  paid boolean,
  paid_at timestamp,
  customer_id bigint,
  customer_email text,
  metadata jsonb,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'payment_request_details',
  rowid_column 'id'
);

-- ---------------------------------------------------------------------------
-- Dedicated account details (`GET /dedicated_account/:id`) - read-only
-- Requires `WHERE id = <id>`.
-- ---------------------------------------------------------------------------
create foreign table paystack.dedicated_account_details (
  id bigint,
  customer_id bigint,
  customer_email text,
  customer_code text,
  account_name text,
  account_number text,
  bank_name text,
  bank_id bigint,
  bank_slug text,
  bank_code text,
  active boolean,
  assigned boolean,
  currency text,
  assignment jsonb,
  created_at timestamp,
  updated_at timestamp,
  attrs jsonb
)
server paystack_server
options (
  resource 'dedicated_account_details',
  rowid_column 'id'
);
