# Paystack Wasm FDW for PostgreSQL

A production-oriented WebAssembly foreign data wrapper (FDW) for PostgreSQL and
[Supabase Wrappers](https://github.com/supabase/wrappers). It exposes Paystack
settlement, transaction, customer, payment-plan, refund, dispute, transfer,
balance, split, payment-request, bank, and related resources as foreign tables
that can be queried with ordinary SQL.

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
| `paystack.settlements` | `GET /settlement` | `status`, `subaccount` / `subaccount_code` (numeric IDs only) | `settlement_date` | Read-only |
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
| `paystack.balances` | `GET /balance` | - | - | Read-only |
| `paystack.balance_ledger` | `GET /balance/ledger` | - | `created_at` | Read-only |
| `paystack.transaction_totals` | `GET /transaction/totals` | - | - | Read-only |
| `paystack.transaction_details` | `GET /transaction/:id` | Required `id = <id>` path filter | - | Read-only |
| `paystack.splits` | `GET /split` | `name`, `active` | `created_at` | Read-only |
| `paystack.payment_requests` | `GET /paymentrequest` | `customer_id`, `status`, `currency` | `created_at` | Read-only |
| `paystack.dedicated_accounts` | `GET /dedicated_account` | `customer_id`, `active`, `currency`, `bank` | - | Read-only |
| `paystack.banks` | `GET /bank` | `country`, `currency`, `type` and capability flags | - | Read-only |
| `paystack.countries` | `GET /country` | - | - | Read-only |
| `paystack.bank_resolutions` | `GET /bank/resolve` | Required `account_number` and `bank_code` | - | Read-only lookup |
| `paystack.bank_validations` | `POST /bank/validate` | Required account and bank details in `WHERE` | - | Read-only lookup |
| `paystack.card_bins` | `GET /decision/bin/:bin` | Required `bin = <first 6 digits>` path filter | - | Read-only lookup |
| `paystack.split_details` | `GET /split/:id` | Required `id = <id>` path filter | - | Read-only |
| `paystack.payment_request_details` | `GET /paymentrequest/:id` | Required `id = <id>` path filter | - | Read-only |
| `paystack.dedicated_account_details` | `GET /dedicated_account/:id` | Required `id = <id>` path filter | - | Read-only |

`DELETE` is not supported on any foreign table. Paystack does not expose a refund
update endpoint, so `UPDATE paystack.refunds` returns a descriptive error.
`bank_validations` sends one targeted POST lookup when selected; it is not a
write operation and cannot be scanned without the required equality filters.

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
| `balances` | `currency text`, `balance bigint` |
| `balance_ledger` | `integration bigint`, `domain text`, `balance bigint`, `currency text`, `difference bigint`, `reason text`, `reference text`, `created_at timestamp`, `updated_at timestamp` |
| `transaction_totals` | `total_transactions bigint`, `unique_customers bigint`, `total_volume bigint`, `total_fees bigint`, `pending_transfers bigint`, `pending_transfers_amount bigint`, `successful_transactions bigint`, `successful_transactions_amount bigint`, `failed_transactions bigint`, `failed_transactions_amount bigint` |
| `transaction_details` | `id bigint`, `domain text`, `status text`, `reference text`, `amount bigint`, `currency text`, `channel text`, `gateway_response text`, `message text`, `paid_at timestamp`, `created_at timestamp`, `fees bigint`, `requested_amount bigint`, `customer_id bigint`, `customer_email text`, `customer_code text`, `authorization_code text`, `bin text`, `last4 text`, `card_type text`, `bank text`, `brand text`, `exp_month text`, `exp_year text`, `plan_code text`, `subaccount_code text`, `order_id bigint`, `ip_address text`, `metadata jsonb`; requires `WHERE id = <id>` |
| `splits` | `id bigint`, `name text`, `type text`, `currency text`, `split_code text`, `active boolean`, `bearer_type text`, `bearer_subaccount text`, `is_dynamic boolean`, `subaccounts jsonb`, `total_subaccounts bigint`, `created_at timestamp`, `updated_at timestamp` |
| `payment_requests` | `id bigint`, `amount bigint`, `currency text`, `due_date timestamp`, `invoice_number text`, `description text`, `line_items jsonb`, `tax jsonb`, `request_code text`, `status text`, `paid boolean`, `paid_at timestamp`, `customer_id bigint`, `customer_email text`, `metadata jsonb`, `created_at timestamp`, `updated_at timestamp` |
| `dedicated_accounts` | `id bigint`, `customer_id bigint`, `customer_email text`, `customer_code text`, `account_name text`, `account_number text`, `bank_name text`, `bank_id bigint`, `bank_slug text`, `bank_code text`, `active boolean`, `assigned boolean`, `currency text`, `assignment jsonb`, `created_at timestamp`, `updated_at timestamp` |
| `banks` | `id bigint`, `name text`, `slug text`, `code text`, `longcode text`, `gateway text`, `pay_with_bank boolean`, `active boolean`, `is_deleted boolean`, `country text`, `currency text`, `type text`, `created_at timestamp`, `updated_at timestamp` |
| `countries` | `id bigint`, `name text`, `iso_code text`, `default_currency_code text`, `integration_defaults jsonb`, `relationships jsonb` |
| `bank_resolutions` | `account_number text`, `bank_code text`, `account_name text`; requires both `account_number` and `bank_code` equality filters |
| `bank_validations` | `account_name text`, `account_number text`, `account_type text`, `bank_code text`, `country_code text`, optional `document_type text` and `document_number text`, `account_accepts_debits boolean`, `account_accepts_credits boolean`, `account_holder_match boolean`, `account_open_for_more_than_three_months boolean`, `account_open boolean`, `verified boolean`, `verification_message text` |
| `card_bins` | `bin text`, `brand text`, `sub_brand text`, `country_code text`, `country_name text`, `card_type text`, `bank text`, `linked_bank_id bigint`; requires a six-digit `bin` equality filter |
| `split_details` | Same columns as `splits`; requires `WHERE id = <id>` |
| `payment_request_details` | Same columns as `payment_requests`; requires `WHERE id = <id>` |
| `dedicated_account_details` | Same columns as `dedicated_accounts`; requires `WHERE id = <id>` |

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
    balances.ts
    balanceLedger.ts
    transactionTotals.ts
    transactionDetails.ts
    splits.ts
    paymentRequests.ts
    dedicatedAccounts.ts
    banks.ts
    countries.ts
    bankResolutions.ts
    bankValidations.ts
    cardBins.ts
    splitDetails.ts
    paymentRequestDetails.ts
    dedicatedAccountDetails.ts
```

Key behaviors:

- **Pagination**: requests use `perPage=50`. Offset pagination (`meta.pageCount`)
  is used when present; cursor pagination (`meta.next`) is followed automatically
  for endpoints that return it (for example customers and transactions).
  Single-object lookups and fixed reference datasets do not receive pagination
  parameters.
- **Pushdown**: equality predicates supported by a Paystack list endpoint are
  sent as query parameters. Date ranges are converted to ISO-8601 strings with
  the host `time` interface and sent as `from`/`to`.
- **Targeted lookups**: transaction details, bank resolution, bank validation,
  and card BIN lookups require the relevant equality predicates. Bank validation
  sends a single `POST /bank/validate` lookup using the required fields in the
  query; it does not initiate a payment or modify a Paystack resource.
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
- A Paystack secret key (`sk_test_...` or `sk_live_...`) or a restricted key
  (`rk_live_...` for live data; see
  [Using a restricted key for live data](#using-a-restricted-key-for-live-data)).
- For the quick start below: Docker and `psql`.
- For building from source: Node.js and `pnpm` (the project pins
  `pnpm@12.29.0`), with the dependencies in `package.json` installed.

## Quick start: use the published Wasm release

New users do not need to clone this repository or build the Wasm component.
The complete setup is in [`sql/schema.sql`](sql/schema.sql). It:

1. Creates the `wrappers` extension and `wasm_wrapper` foreign data wrapper.
2. Creates `paystack_server` pointing at the tagged Wasm asset published in
   [GitHub Releases](https://github.com/Lymore01/paystack-wasm-fdw/releases)
   (`fdw_package_url`), together with `fdw_package_name`,
   `fdw_package_version`, and `fdw_package_checksum`.
3. Creates the `paystack` schema and all 26 foreign tables.

The repository is public, so PostgreSQL can download the release asset without
credentials. The Wrappers host caches a downloaded package by URL, package name,
version, and PostgreSQL user OID, and reuses a cached file without re-checking
its checksum. Each release therefore gets its own tag URL and version; updating
is done by pointing at the new release rather than by clearing a cache.

The URL, version, and checksum in `sql/schema.sql` are the authoritative values
for the current release. The checksum pins the exact `.wasm` asset attached to
that release.

### 1. Download the schema

```powershell
curl.exe -fsSL https://raw.githubusercontent.com/Lymore01/paystack-wasm-fdw/main/sql/schema.sql -o schema.sql
```

Or copy [`sql/schema.sql`](sql/schema.sql) directly from the repository.

### 2. Set your Paystack API key

Edit `schema.sql` and replace `REPLACE_WITH_YOUR_PAYSTACK_SECRET_KEY` in the
`paystack_server` options. You can use a secret key (`sk_test_...` or
`sk_live_...`) or a restricted key such as `rk_live_...` (see
[Using a restricted key for live data](#using-a-restricted-key-for-live-data)).
For Supabase Vault, comment out `api_key` and use `api_key_id` instead (see
[Credential option A](#credential-option-a-supabase-vault-recommended)).
Do not commit real API keys.

### 3. Start PostgreSQL with Wrappers

```powershell
docker run --name paystack-pg --rm `
  -e POSTGRES_PASSWORD=postgres `
  -p 54322:5432 `
  supabase/postgres:17.4.1.016
```

### 4. Apply the schema

```powershell
psql postgres://postgres:postgres@localhost:54322/postgres -f .\schema.sql
```

### 5. Smoke test

```sql
select id, status, currency, total_amount, settlement_date
from paystack.settlements
where status = 'success'
limit 5;
```

### Updating to a newer release

When a new version is published, update all three package options together:

```sql
alter server paystack_server options (
  set fdw_package_url 'https://github.com/Lymore01/paystack-wasm-fdw/releases/download/vX.Y.Z/paystack_settlements_fdw.wasm',
  set fdw_package_version 'X.Y.Z',
  set fdw_package_checksum '<sha256 of the vX.Y.Z release asset>'
);
```

Changing `fdw_package_url` and `fdw_package_version` creates a new host cache
entry. Do not update only `fdw_package_checksum`: an already-cached component
is reused without re-verifying the checksum. The current values are always in
[`sql/schema.sql`](sql/schema.sql).

### Credential option A: Supabase Vault (recommended)

Store the Paystack secret key or restricted key in Vault and reference its UUID
with `api_key_id`:

```sql
create extension if not exists supabase_vault with schema vault;

select vault.create_secret(
  'sk_live_your_paystack_secret_key',
  'paystack_api_key',
  'Paystack API key for the Wasm FDW'
) as api_key_id;
```

A restricted key (`rk_live_...`) can be stored the same way. Then comment out
`api_key` and set `api_key_id 'the-returned-uuid'` in the `paystack_server`
options. The guest calls `getVaultSecret(api_key_id)` during `init()`.

### Credential option B: direct `api_key` (local / plain PostgreSQL)

For local development or a PostgreSQL instance without Vault, use `api_key`
directly as in `sql/schema.sql`:

```sql
api_key 'sk_test_your_paystack_secret_key'
-- or a restricted key for read-only live queries:
-- api_key 'rk_live_your_restricted_key'
```

Do not commit real API keys. In production, prefer Vault or another secret
manager, and use a key with only the permissions your integration needs.

### Using a restricted key for live data

Developers can query live Paystack data with a Paystack **restricted key**
(`rk_live_...`) instead of the live secret key. A restricted key can only call
the endpoints covered by the scopes you grant, so a read-only key cannot move
money or modify Paystack resources. Use a test key (`rk_test_...`) for test
data, but note that Paystack does not process settlements in test mode; use
`rk_live_...` to query live settlements.

Create one in the Paystack Dashboard under **API Configuration -> Restricted
API keys -> Create restricted key** while in live mode. Select **Read** for each
resource you query; for example:

- `transactions:read` — transactions, transaction totals, and transaction details
- `settlements:read` — settlements and settlement transactions
- `customers:read` — customers
- `subaccounts:read` — subaccounts
- `plans:read` — plans
- `disputes_refunds:read` — disputes and refunds
- `transfers:read` — transfers and transfer recipients
- `balance:read` — balances and balance ledger
- `payment_requests:read` — payment requests

`Write` includes `Read`; add a write scope only if you use the FDW's write
paths: `subaccounts:write`, `plans:write`, or `disputes_refunds:write` for
refund inserts. Paystack's
[Scopes reference](https://paystack.com/docs/v2/api/authentication#scopes)
lists the complete set; if a table returns `403`, add the scope named in the
error message (subscriptions and some lookup endpoints may need additional
scopes).

Use the restricted key anywhere the FDW accepts Paystack credentials:

```sql
-- Direct option
api_key 'rk_live_your_restricted_key'
```

or store `rk_live_...` in Supabase Vault and reference the returned UUID with
`api_key_id`. The FDW sends the key as `Authorization: Bearer ...`; no other
configuration changes are needed. A `403` response with "This restricted key
is not permitted to perform this action" means the key is missing a scope;
`401 Invalid key` means it is invalid, revoked, or expired.

Restricted keys are still secrets: never commit them, use an expiration date
and Paystack's IP allowlist where practical, and revoke them when no longer
needed.

## Building from source (contributors)

### Build and verify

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

`jco componentize` output is not byte-reproducible across runs, so the
checksum in `sql/schema.sql` must come from the exact `.wasm` artifact attached
to the GitHub release. To hash a local build:

```powershell
(Get-FileHash .\paystack_settlements_fdw.wasm -Algorithm SHA256).Hash.ToLower()
```

### Test a local build

Serve the project directory over HTTP so the PostgreSQL container can download
`paystack_settlements_fdw.wasm` through `host.docker.internal`:

```powershell
# In a second PowerShell window, from the repository root
python -m http.server 8000
# or: pnpm.cmd dlx http-server . -p 8000
```

Start PostgreSQL with a host-gateway alias:

```powershell
docker run --name paystack-pg --rm `
  -e POSTGRES_PASSWORD=postgres `
  -p 54322:5432 `
  --add-host=host.docker.internal:host-gateway `
  supabase/postgres:17.4.1.016
```

In `sql/schema.sql`, replace the `fdw_package_url`, `fdw_package_version`, and
`fdw_package_checksum` options with your local artifact:

```sql
fdw_package_url 'http://host.docker.internal:8000/paystack_settlements_fdw.wasm',
fdw_package_version '0.1.0-local',
fdw_package_checksum '<local sha256>'
```

Then apply it and run the smoke test:

```powershell
psql postgres://postgres:postgres@localhost:54322/postgres -f .\schema.sql
```

If you already applied the schema and rebuilt the Wasm file, update the server
in place. Change the URL or version as well as the checksum so the host cache
is not reused:

```sql
alter server paystack_server options (
  set fdw_package_url 'http://host.docker.internal:8000/paystack_settlements_fdw.wasm?v=<new-sha256>',
  set fdw_package_version '0.1.0-local-<n>',
  set fdw_package_checksum '<new-sha256>'
);
```

## Releasing a new version (maintainers)

The [`.github/workflows/release.yml`](.github/workflows/release.yml) workflow
runs on `v*` tag pushes, on published GitHub releases, and manually from the
Actions tab (`Release Wasm FDW` -> `Run workflow` with a tag such as `v0.1.0`).
It installs dependencies, type-checks, builds and componentizes the Wasm guest,
computes the SHA-256 of the built artifact, and creates a GitHub release
containing `paystack_settlements_fdw.wasm` and
`paystack_settlements_fdw.wasm.sha256` (or uploads those assets to an existing
release that only has GitHub's auto-generated source archives). It then updates
`fdw_package_url`, `fdw_package_version`, and `fdw_package_checksum` in
`sql/schema.sql` on `main` and commits the change as `github-actions[bot]`. The
workflow needs `contents: write`; if `main` is protected, update those three
values manually from the release notes instead.

To cut a release:

1. Bump the package version in `wit/world.wit` (for example `@0.1.1`) when the
   interface or artifact version changes, and commit.
2. Tag and push (or create the tag through a published GitHub release):

   ```powershell
   git tag v0.1.1
   git push origin v0.1.1
   ```

   Note: creating a release with the GitHub web UI creates the tag but does not
   emit a tag `push` event; the workflow's `release: published` trigger handles
   that path. If neither trigger ran, start `Release Wasm FDW` manually from
   the Actions tab on the `main` branch with the release tag as input. Manual
   runs check out the selected branch's latest commit, while tag/release runs
   build the tagged commit, so the tag must include the current build config
   (`pnpm-workspace.yaml`).
3. Watch the workflow and verify the new release has the `.wasm` asset and that
   the follow-up `sql/schema.sql` commit updated `main`.

Never replace an asset on an existing release: use a new tag, and keep
`fdw_package_version` in step with it. `fdw_package_url` must remain publicly
reachable without authentication for the Wrappers host to download it.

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
where subaccount  IS NULL
  and status = 'success'
  and settlement_date >= '2026-12-01T00:00:00Z'
order by settlement_date desc;
```

Pushdown sent to Paystack: `status=success` and `from=<ISO timestamp>` derived
from `settlement_date >= ...`. `subaccount` / `subaccount_code` are only pushed
when the value is a numeric subaccount ID; non-numeric values such as `'none'`
or `ACCT_...` codes are not sent and are filtered locally by PostgreSQL.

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
  and currency = 'KES';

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

### Balances, splits, payment requests, and reference data

```sql
select currency, balance
from paystack.balances;

select currency, balance, difference, reason, reference, created_at
from paystack.balance_ledger
where created_at >= '2026-01-01T00:00:00Z';

select total_transactions, total_volume, total_fees, successful_transactions
from paystack.transaction_totals;

select id, name, split_code, active, subaccounts
from paystack.splits
where active = true;

select request_code, customer_email, amount, currency, status, due_date, paid
from paystack.payment_requests
where status = 'pending'
  and created_at >= '2026-01-01T00:00:00Z';

select id, name, split_code, active, subaccounts
from paystack.split_details
where id = 2703655;

select request_code, customer_email, amount, status, due_date, paid
from paystack.payment_request_details
where id = 12345;

select id, customer_email, account_number, bank_name, currency, active
from paystack.dedicated_account_details
where id = 8723;

select name, code, country, currency, active
from paystack.banks
where country = 'Kenya' LIMIT 5;

select customer_id, account_name, account_number, bank_name, currency, active
from paystack.dedicated_accounts
where customer_id = 84312;

select name, iso_code, default_currency_code
from paystack.countries;
```

### Targeted transaction and account lookups

```sql
select id, reference, amount, status, customer_email
from paystack.transaction_details
where id = 5991760;

select account_number, account_name
from paystack.bank_resolutions
where account_number = '0022728151'
  and bank_code = '063';

select verified, account_holder_match, verification_message
from paystack.bank_validations
where account_name = 'Example Customer'
  and account_number = '0022728151'
  and account_type = 'personal'
  and bank_code = '063'
  and country_code = 'NG';

select bin, brand, card_type, bank, country_code
from paystack.card_bins
where bin = '539983';
```

`bank_resolutions` requires both account number and bank code. `bank_validations`
requires account name, account number, account type, bank code, and country code;
document fields are optional. `card_bins` requires the first six card digits.
Do not store or log full card numbers; the BIN lookup needs only the first six
digits.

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
  'MPESA',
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
  'KES',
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
  'KES',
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
- Modifying read-only resources raises a read-only error. `bank_validations`
  uses a POST only for its targeted `SELECT` lookup and is not writable.
- Updating with only unwritable columns (for example only `attrs`) raises an
  error rather than sending an empty request.

## Limitations and operational notes

- **No sort or limit pushdown**: Paystack list endpoints are paginated and the
  wrapper retrieves all pages before PostgreSQL applies `ORDER BY`, `LIMIT`, or
  local filtering. Always include supported `WHERE` predicates to reduce the
  remote result set.
- **One settlement per scan**: `settlement_transactions` scans a single
  settlement batch because its Paystack endpoint takes one id in the path.
- **Targeted endpoints**: `transaction_details` and `card_bins` require the
  path identifier in the SQL predicate. `bank_resolutions` requires both
  account-number and bank-code predicates. `bank_validations` is a POST-backed
  read lookup and requires all mandatory body inputs in its `WHERE` clause.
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
  Paystack secret and restricted keys in Vault or another secret manager.
