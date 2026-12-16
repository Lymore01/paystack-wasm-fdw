# Paystack Wasm FDW for PostgreSQL

A production-oriented WebAssembly foreign data wrapper (FDW) for PostgreSQL and
[Supabase Wrappers](https://github.com/supabase/wrappers). It exposes Paystack
settlement, transaction, customer, payment-plan, refund, dispute, transfer, and
related resources as foreign tables that can be queried with ordinary SQL.

The guest is a synchronous QuickJS Wasm component built from TypeScript. It uses
only pure ES2022 JavaScript and the `supabase:wrappers/*@0.1.0` WIT imports
(`http`, `time`, `types`, and `utils`). It does not depend on Node.js or browser
APIs such as `fetch`, `URL`, `URLSearchParams`, `Buffer`, `TextEncoder`, or
`crypto`.

The original `settlements` and `settlement_transactions` tables remain
backward-compatible with the existing `sql` options (`resource 'settlements'`
and `resource 'settlement_transactions'`) and column names.

## Supported resources

| Foreign table | Paystack endpoint | Equality pushdown (`WHERE col = value`) | Date-range pushdown (`from` / `to`) | Write support |
| --- | --- | --- | --- | --- |
| `paystack.settlements` | `GET /settlement` | `status`, `subaccount` / `subaccount_code` | `settlement_date` | Read-only |
| `paystack.settlement_transactions` | `GET /settlement/:id/transactions` | Path id from required `settlement_id = <id>` | `created_at` | Read-only |
| `paystack.transactions` | `GET /transaction` | `status`, `customer_id`, `amount` | `created_at` | Read-only |
| `paystack.customers` | `GET /customer` | - | `created_at` | Read-only |
| `paystack.subaccounts` | `GET /subaccount` | - | `created_at` | `INSERT`, `UPDATE` |
| `paystack.plans` | `GET /plan` | `status`, `interval`, `amount` | `created_at` | `INSERT`, `UPDATE` |
| `paystack.subscriptions` | `GET /subscription` | `customer_id`, `plan_id` | `created_at` | Read-only |
| `paystack.refunds` | `GET /refund` | `transaction`, `currency` | `created_at` | `INSERT` only |
| `paystack.disputes` | `GET /dispute` | `status`, `transaction_id` | `created_at` | Read-only |
| `paystack.transfers` | `GET /transfer` | `recipient_id`, `status` | `created_at` | Read-only |
| `paystack.transfer_recipients` | `GET /transferrecipient` | - | `created_at` | Read-only |

`DELETE` is not supported on any foreign table. Paystack does not expose a refund
update endpoint, so `UPDATE paystack.refunds` returns a descriptive error.

### Column reference

The authoritative SQL types and definitions are in [`sql/schema.sql`](sql/schema.sql).
Every table also includes `attrs jsonb`, which preserves the complete raw Paystack
JSON object for that row. `settlements` additionally exposes `raw_data jsonb` as
a compatibility alias for `attrs`.

| Resource | Columns exposed (in addition to `attrs`) |
| --- | --- |
| `settlements` | `id bigint`, `domain text`, `status text`, `currency text`, `total_amount bigint`, `effective_amount bigint`, `total_fees bigint`, `total_processed bigint`, `subaccount text`, `subaccount_code text` *(alias of `subaccount`)*, `settlement_date timestamp`, `created_at timestamp`, `integration bigint`, `deductions bigint`, `settled_by text`, `updated_at timestamp` |
| `settlement_transactions` | `id bigint`, `settlement_id bigint`, `reference text`, `amount bigint`, `currency text`, `status text`, `created_at timestamp`, `domain text`, `channel text`, `gateway_response text`, `paid_at timestamp`, `fees bigint`, `customer_id bigint`, `customer_email text`, `customer_code text`, `authorization_code text`, `subaccount_code text`, `metadata jsonb` |
| `transactions` | `id bigint`, `domain text`, `status text`, `reference text`, `amount bigint`, `currency text`, `channel text`, `gateway_response text`, `message text`, `paid_at timestamp`, `created_at timestamp`, `fees bigint`, `requested_amount bigint`, `customer_id bigint`, `customer_email text`, `customer_code text`, `authorization_code text`, `bin text`, `last4 text`, `card_type text`, `bank text`, `brand text`, `exp_month text`, `exp_year text`, `plan_code text`, `subaccount_code text`, `order_id bigint`, `ip_address text`, `metadata jsonb` |
| `customers` | `id bigint`, `integration bigint`, `domain text`, `first_name text`, `last_name text`, `email text`, `phone text`, `customer_code text`, `risk_action text`, `metadata jsonb`, `identified boolean`, `created_at timestamp`, `updated_at timestamp` |
| `subaccounts` | `id bigint`, `integration bigint`, `domain text`, `subaccount_code text`, `business_name text`, `description text`, `primary_contact_name text`, `primary_contact_email text`, `primary_contact_phone text`, `percentage_charge double precision`, `settlement_bank text`, `bank_id bigint`, `bank_code text` *(write-only input)*, `account_number text`, `account_name text`, `currency text`, `active boolean`, `is_verified boolean`, `settlement_schedule text`, `product text`, `metadata jsonb`, `created_at timestamp`, `updated_at timestamp` |
| `plans` | `id bigint`, `integration bigint`, `domain text`, `name text`, `plan_code text`, `description text`, `amount bigint`, `interval text`, `status text`, `currency text`, `send_invoices boolean`, `send_sms boolean`, `hosted_page boolean`, `hosted_page_url text`, `hosted_page_summary text`, `invoice_limit bigint`, `subscriptions jsonb`, `created_at timestamp`, `updated_at timestamp`, `update_existing_subscriptions boolean` *(write-only input)* |
| `subscriptions` | `id bigint`, `integration bigint`, `domain text`, `subscription_code text`, `status text`, `quantity bigint`, `amount bigint`, `currency text`, `customer_id bigint`, `customer_code text`, `customer_email text`, `plan_id bigint`, `plan_code text`, `plan_name text`, `authorization_code text`, `start timestamp`, `next_payment_date timestamp`, `open_invoice text`, `email_token text`, `cron_expression text`, `easy_cron_id text`, `created_at timestamp`, `updated_at timestamp` |
| `refunds` | `id bigint`, `integration bigint`, `domain text`, `transaction bigint`, `dispute bigint`, `settlement text`, `amount bigint`, `deducted_amount bigint`, `currency text`, `channel text`, `fully_deducted boolean`, `refunded_by text`, `refunded_at timestamp`, `expected_at timestamp`, `customer_note text`, `merchant_note text`, `status text`, `created_at timestamp`, `updated_at timestamp` |
| `disputes` | `id bigint`, `refund_amount bigint`, `currency text`, `status text`, `resolution text`, `domain text`, `transaction_id bigint`, `transaction_reference text`, `category text`, `customer_id bigint`, `customer_email text`, `customer_code text`, `bin text`, `last4 text`, `due_at timestamp`, `resolved_at timestamp`, `evidence jsonb`, `attachments jsonb`, `note text`, `history jsonb`, `messages jsonb`, `created_at timestamp`, `updated_at timestamp` |
| `transfers` | `id bigint`, `integration bigint`, `domain text`, `amount bigint`, `currency text`, `source text`, `source_details jsonb`, `reason text`, `status text`, `transfer_code text`, `reference text`, `recipient_id bigint`, `recipient_code text`, `recipient_name text`, `recipient_type text`, `recipient_details jsonb`, `failures jsonb`, `created_at timestamp`, `updated_at timestamp` |
| `transfer_recipients` | `id bigint`, `integration bigint`, `domain text`, `type text`, `currency text`, `name text`, `description text`, `recipient_code text`, `active boolean`, `details jsonb`, `account_number text`, `account_name text`, `bank_code text`, `bank_name text`, `metadata jsonb`, `created_at timestamp`, `updated_at timestamp` |

Nested Paystack objects are flattened into useful columns where appropriate
(for example `customer.id` -> `customer_id`, `recipient.recipient_code` ->
`recipient_code`, `plan.plan_code` -> `plan_code`). Missing or `null` API values
become SQL `NULL`; type coercion never throws a runtime type panic for an
unexpected JSON shape.

## How it works

Source layout:

```text
src/
  index.ts                      # WIT routines exports and init
  http.ts                       # Paystack HTTP client and error handling
  scan.ts                       # scan lifecycle, pagination, row emission
  modify.ts                     # INSERT / UPDATE / DELETE handling
  pushdown.ts                   # qual -> Paystack query parameter translation
  mapping.ts                    # JSON item -> PostgreSQL Cell conversion
  coerce.ts                     # safe primitive / timestamp / JSON coercion
  errors.ts                     # guest error helpers
  resources/
    index.ts                    # resource registry and aliases
    types.ts                    # resource metadata types
    helpers.ts                  # column builders and write transforms
    settlements.ts
    settlementTransactions.ts
    transactions.ts
    customers.ts
    subaccounts.ts
    plans.ts
    subscriptions.ts
    refunds.ts
    disputes.ts
    transfers.ts
    transferRecipients.ts
```

Key behaviors:

- **Pagination**: requests use `perPage=50`. Offset pagination (`meta.pageCount`)
  is used when present; cursor pagination (`meta.next`) is followed automatically
  for endpoints that return it (for example customers and transactions).
- **Pushdown**: equality predicates supported by a Paystack list endpoint are
  sent as query parameters. Date ranges are converted to ISO-8601 strings with
  the host `time` interface and sent as `from`/`to`.
- **Correctness of date pushdown**: `>` and `>=` both map to an inclusive
  `from`; `<` and `<=` both map to an inclusive `to`. The pushed range is
  therefore always a superset of the SQL predicate. PostgreSQL rechecks the
  original `WHERE` condition locally, so boundary semantics remain exact.
- **Unsupported quals**: `OR` expressions, array-valued quals (`IN (...)`),
  unknown columns, and expressions on non-pushdown columns are left for local
  PostgreSQL evaluation.
- **Errors**: non-2xx responses, `{"status": false, ...}` responses, invalid
  JSON, and unsupported operations raise errors prefixed with `host: 'guest':`
  and include the Paystack HTTP status, message, and error details when available.
- **Raw payload**: `attrs` is populated with `JSON.stringify(item)` for every
  scanned row.

## Prerequisites

- PostgreSQL with the Supabase Wrappers extension and Wasm FDW support
  (`wasm_fdw_handler` / `wasm_fdw_validator`). The `supabase/postgres` Docker
  images include the extension; for Supabase projects, enable `wrappers`.
- A Paystack secret key (`sk_test_...` or `sk_live_...`).
- For building from source: Node.js and `pnpm` (the project pins
  `pnpm@12.29.0`), with the dependencies in `package.json` installed.

## Build and verify

```powershell
pnpm.cmd install
pnpm.cmd exec tsc --noEmit
pnpm.cmd build
pnpm.cmd componentize
```

On Windows PowerShell, use `pnpm.cmd` if script execution policy blocks
`pnpm.ps1`. `pnpm.cmd build` bundles `src/index.ts` to `dist/index.js`, and
`pnpm.cmd componentize` produces `paystack_settlements_fdw.wasm` using the
QuickJS synchronous backend:

```text
jco componentize dist/index.js --wit ./wit --world-name paystack-wasm-fdw ^
  --backend quickjs --backend-qjs-stub-wasi --backend-qjs-disable-async ^
  -o paystack_settlements_fdw.wasm
```

Compute the SHA-256 checksum used by the foreign server option:

```powershell
(Get-FileHash .\paystack_settlements_fdw.wasm -Algorithm SHA256).Hash.ToLower()
```

For this build the checksum is:

```text
cbc921a31b84a91ce8f2ab53339fa402c0627a6973a9d9e91c90453a6fe845d8

```

If you rebuild the Wasm file, update `fdw_package_checksum` and the `?v=` query
string in `fdw_package_url` in `sql/schema.sql` (or with `ALTER SERVER`) to the
new checksum. The Wrappers host caches downloaded packages by URL, package name,
version, and PostgreSQL user OID, and does not revalidate a cached file against
the checksum; changing the URL (for example via `?v=<sha256>`) or bumping
`fdw_package_version` prevents stale cached builds from being reused.

## Installing in PostgreSQL / Supabase

The complete runnable setup is in [`sql/schema.sql`](sql/schema.sql). It:

1. Creates the `wrappers` extension and `wasm_wrapper` foreign data wrapper.
2. Creates `paystack_server` with the Wasm package URL, name, version, and
   checksum.
3. Creates the `paystack` schema and all eleven foreign tables.

### Credential option A: Supabase Vault (recommended)

Store the Paystack secret in Vault and reference its UUID with `api_key_id`:

```sql
create extension if not exists supabase_vault with schema vault;

select vault.create_secret(
  'sk_live_your_paystack_secret_key',
  'paystack_api_key',
  'Paystack API key for the Wasm FDW'
) as api_key_id;
```

Then configure the server with `api_key_id 'the-returned-uuid'`. The guest calls
`getVaultSecret(api_key_id)` during `init()`.

### Credential option B: direct `api_key` (local / plain PostgreSQL)

For local development or a PostgreSQL instance without Vault, comment out
`api_key_id` and set `api_key` directly:

```sql
create server paystack_server
  foreign data wrapper wasm_wrapper
  options (
    fdw_package_url 'http://host.docker.internal:8000/paystack_settlements_fdw.wasm?v=cbc921a31b84a91ce8f2ab53339fa402c0627a6973a9d9e91c90453a6fe845d8
',
    fdw_package_name 'lymore01:paystack-wasm-fdw',
    fdw_package_version '0.1.0',
    fdw_package_checksum 'cbc921a31b84a91ce8f2ab53339fa402c0627a6973a9d9e91c90453a6fe845d8
',
    api_url 'https://api.paystack.co',
    api_key 'sk_test_your_paystack_secret_key'
  );
```

Do not commit real API keys. In production, prefer Vault or another secret
manager, and use a key with only the permissions your integration needs.

### Local development: Windows PowerShell + Docker PostgreSQL

1. Build the Wasm file and compute its checksum from the project directory:

   ```powershell
   pnpm.cmd build
   pnpm.cmd componentize
   (Get-FileHash .\paystack_settlements_fdw.wasm -Algorithm SHA256).Hash.ToLower()
   ```

2. Serve the project directory over HTTP so the PostgreSQL container can download
   `paystack_settlements_fdw.wasm` through `host.docker.internal`:

   ```powershell
   # In a second PowerShell window, from the repository root
   python -m http.server 8000
   # or: pnpm.cmd dlx http-server . -p 8000
   ```

3. Start a PostgreSQL container with the Wrappers-enabled Supabase image:

   ```powershell
   docker run --name paystack-pg --rm `
     -e POSTGRES_PASSWORD=postgres `
     -p 54322:5432 `
     --add-host=host.docker.internal:host-gateway `
     supabase/postgres:17.4.1.016
   ```

4. Edit `sql/schema.sql` if needed (replace the checksum, Vault UUID, or use the
   direct `api_key` option), then apply it:

   ```powershell
   psql postgres://postgres:postgres@localhost:54322/postgres -f .\sql\schema.sql
   ```

   If you applied an older schema and only rebuilt the Wasm file, update both
   the URL cache key and the checksum in place:

   ```sql
   alter server paystack_server options (
     set fdw_package_url 'http://host.docker.internal:8000/paystack_settlements_fdw.wasm?v=NEW_SHA256_HERE',
     set fdw_package_checksum 'NEW_SHA256_HERE'
   );
   ```

5. Smoke test:

   ```sql
   select id, status, currency, total_amount, settlement_date
   from paystack.settlements
   where status = 'success'
   limit 5;
   ```

   For the original `migration.sql` workflow, `paystack_server` uses
   `fdw_package_url 'http://host.docker.internal:8000/paystack_settlements_fdw.wasm?v=cbc921a31b84a91ce8f2ab53339fa402c0627a6973a9d9e91c90453a6fe845d8
'`,
   so keep the HTTP server running whenever PostgreSQL needs to fetch/caches the
   Wasm package.

## Query examples

### Basic settlement query (backward-compatible columns)

```sql
select
  id,
  status,
  total_amount / 100.0 as gross_kes,
  total_fees / 100.0 as fees_kes,
  effective_amount / 100.0 as net_settled_kes,
  settlement_date
from paystack.settlements
where subaccount = 'none'
  and status = 'success'
  and settlement_date >= '2026-12-01T00:00:00Z'
order by settlement_date desc;
```

Pushdown sent to Paystack: `status=success`, `subaccount=none`, and
`from=<ISO timestamp>` derived from `settlement_date >= ...`.

### Settlement transactions for one payout

```sql
select
  id,
  reference,
  amount / 100.0 as amount_kes,
  status,
  created_at
from paystack.settlement_transactions
where settlement_id = 8610870
  and created_at >= '2026-09-01T00:00:00Z'
  and created_at < '2026-10-01T00:00:00Z'
order by created_at;
```

`settlement_id = 8610870` selects the path
`/settlement/8610870/transactions`; omitting it raises a clear error.

### Transaction filtering with equality and date-range pushdown

```sql
select id, reference, amount, fees, status, channel, created_at
from paystack.transactions
where customer_id = 181873746
  and status = 'success'
  and amount = 40333
  and created_at >= '2026-08-01T00:00:00Z'
  and created_at <= '2026-08-31T23:59:59Z'
order by created_at desc;
```

### Customers, subaccounts, plans, and subscriptions

```sql
select email, customer_code, created_at
from paystack.customers
where created_at >= '2026-01-01T00:00:00Z';

select subaccount_code, business_name, settlement_bank, active
from paystack.subaccounts
where created_at >= '2026-01-01T00:00:00Z';

select id, name, plan_code, amount, interval, currency
from paystack.plans
where interval = 'monthly'
  and amount = 500000;

select id, subscription_code, status, customer_email, plan_code, next_payment_date
from paystack.subscriptions
where customer_id = 84312
  and plan_id = 1716;
```

### Refunds, disputes, transfers, and recipients

```sql
select id, transaction, amount, status, created_at
from paystack.refunds
where transaction = 1641
  and currency = 'NGN';

select id, status, transaction_id, transaction_reference, due_at, created_at
from paystack.disputes
where status = 'pending'
  and transaction_id = 5991760;

select id, transfer_code, amount, status, recipient_code, created_at
from paystack.transfers
where recipient_id = 28
  and status = 'success'
  and created_at >= '2026-01-01T00:00:00Z';

select id, recipient_code, name, account_number, bank_name, active
from paystack.transfer_recipients
where created_at >= '2026-01-01T00:00:00Z';
```

## Cross-table reconciliation examples

### Reconcile a settlement batch against its individual transactions

```sql
select
  s.id as settlement_id,
  s.settlement_date,
  count(tx.id) as transaction_count,
  sum(tx.amount) / 100.0 as transaction_total_kes,
  s.total_processed / 100.0 as settlement_total_kes,
  (s.total_processed - sum(tx.amount)) / 100.0 as variance_kes
from paystack.settlements s
join paystack.settlement_transactions tx
  on tx.settlement_id = s.id
where s.id = 3090024
  and tx.settlement_id = 3090024
group by s.id, s.settlement_date, s.total_processed;
```

Keep the literal `tx.settlement_id = <id>` predicate when querying
`settlement_transactions`: Paystack's endpoint embeds one settlement id in the
URL path, so the wrapper requires a constant equality on `settlement_id` for
that foreign scan.

### Reconcile refunds with the original transactions in a date window

```sql
select
  t.id as transaction_id,
  t.reference,
  t.amount / 100.0 as paid_amount,
  r.amount / 100.0 as refunded_amount,
  r.status as refund_status,
  t.created_at as paid_at
from paystack.transactions t
join paystack.refunds r
  on r.transaction = t.id
where t.created_at >= '2026-11-01T00:00:00Z'
  and t.created_at < '2026-12-01T00:00:00Z';
```

For heavy tables such as `transactions`, keep a pushed-down date range,
`customer_id`, `status`, or `amount` predicate in the query. `id` is not a
Paystack list-query filter, so `WHERE t.id = ...` alone cannot narrow the remote
request.

## Write support

The Wasm host passes `rowid_column` during modifications. Every foreign table
in `sql/schema.sql` defines `rowid_column 'id'` so modification attempts reach
the guest and produce a descriptive error for read-only resources; the writable
resources are `subaccounts`, `plans`, and `refunds`. `RETURNING` is not supported by the
Wasm FDW host, and `INSERT ... ON CONFLICT` is not available on foreign tables;
issue a follow-up `SELECT` to read the created or updated resource.

### Insert and update a subaccount

The read-side column is `settlement_bank` (the bank name returned by Paystack),
while writes use the Paystack bank code. Supply the write-only `bank_code`
column on `INSERT` (sent as `settlement_bank` to `POST /subaccount`) and on
`UPDATE` (sent as `bank_code` to `PUT /subaccount/:id`).

```sql
insert into paystack.subaccounts (
  business_name,
  bank_code,
  account_number,
  percentage_charge,
  description,
  primary_contact_email,
  metadata
) values (
  'Oasis',
  '058',
  '0123456047',
  30,
  'IT services',
  'billing@example.com',
  '{"custom_fields":[]}'::jsonb
);

update paystack.subaccounts
set
  business_name = 'Oasis Global',
  active = true,
  description = 'Provide IT services',
  primary_contact_phone = '+2348000000000'
where id = 1151727;
```

Required `INSERT` columns: `business_name`, `bank_code` (mapped to
`settlement_bank`), `account_number`, and `percentage_charge`.

### Insert and update a plan

```sql
insert into paystack.plans (
  name,
  amount,
  interval,
  currency,
  send_invoices,
  send_sms,
  description,
  invoice_limit
) values (
  'Monthly retainer',
  500000,
  'monthly',
  'NGN',
  true,
  true,
  'Monthly support plan',
  12
);

update paystack.plans
set
  name = 'Monthly retainer (2026)',
  amount = 550000,
  update_existing_subscriptions = true
where id = 28;
```

Required `INSERT` columns: `name`, `amount`, and `interval`.
`update_existing_subscriptions` is write-only for `UPDATE` and reads back as
`NULL`.

### Insert a refund (insert-only)

Paystack exposes `POST /refund` but no refund update endpoint. `UPDATE` on
`paystack.refunds` is therefore rejected with a descriptive error.

```sql
insert into paystack.refunds (
  transaction,
  amount,
  currency,
  customer_note,
  merchant_note
) values (
  1641,
  500000,
  'NGN',
  'Duplicate charge',
  'Refund approved'
);
```

Required `INSERT` column: `transaction`. The `transaction` column is `bigint`
and expects the numeric Paystack transaction ID; the wrapper sends it to Paystack
as the refund `transaction` field. Omit optional columns or set them to `NULL`
to leave them out of the request body.

### Unsupported modifications

- `DELETE` raises `host: 'guest': DELETE is not supported for '...'`.
- `UPDATE paystack.refunds` raises a message explaining that no Paystack refund
  update endpoint exists.
- Modifying read-only resources (`settlements`, `settlement_transactions`,
  `transactions`, `customers`, `subscriptions`, `disputes`, `transfers`,
  `transfer_recipients`) raises a read-only error.
- Updating with only unwritable columns (for example only `attrs`) raises an
  error rather than sending an empty request.

## Limitations and operational notes

- **No sort or limit pushdown**: Paystack list endpoints are paginated and the
  wrapper retrieves all pages before PostgreSQL applies `ORDER BY`, `LIMIT`, or
  local filtering. Always include supported `WHERE` predicates to reduce the
  remote result set.
- **One settlement per scan**: `settlement_transactions` scans a single
  settlement batch because its Paystack endpoint takes one id in the path.
- **Pagination**: page size is fixed at 50 in this version. Offset and cursor
  metadata are handled automatically.
- **Type mapping**: Paystack integers map to PostgreSQL `bigint` (`i64`),
  percentages to `double precision` (`f64`), flags such as `active` and
  `fully_deducted` to `boolean`, ISO timestamps to `timestamp` microseconds,
  and nested objects/arrays to `jsonb` or flattened `text` columns. Timestamps
  are exchanged in UTC; PostgreSQL `timestamp` values represent the Paystack UTC
  instant.
- **Nullable fields**: API fields that are missing or `null` become SQL `NULL`.
  Foreign table columns are intentionally nullable so schema variations across
  Paystack responses do not fail scans.
- **Attrs fallback**: use `attrs` when you need fields not exposed as typed
  columns, for example `attrs ->> 'channel'` or JSON operators on the raw
  payload.
- **Rate limits and retries**: the Wrappers Wasm HTTP host applies its own
  transient retry policy; persistent HTTP or Paystack `status: false` responses
  surface as guest errors without silently returning partial data.
- **Security**: treat the Wasm file as executable code, serve it only from a
  trusted HTTPS (or local development) endpoint, pin the checksum, and store
  Paystack secret keys in Vault or another secret manager.
