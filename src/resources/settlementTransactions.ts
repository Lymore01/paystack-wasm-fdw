import { defineResource } from "./types.js";
import { col, subaccountCode } from "./helpers.js";

export const settlementTransactions = defineResource({
  name: "settlement_transactions",
  path: "settlement",
  requiredQuals: [
    {
      field: "settlement_id",
      contextKey: "settlementId",
      message: "Querying 'settlement_transactions' requires a WHERE settlement_id = <id> predicate",
    },
  ],
  pathFor: (ctx) =>
    `settlement/${encodeURIComponent(ctx.settlementId ?? "")}/transactions`,
  // The settlement-transactions endpoint accepts `from`/`to` (mapped to the
  // transaction created_at) but no equality filters other than the path id.
  pushdown: {
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("id", "i64"),
    {
      name: "settlement_id",
      kind: "i64",
      virtual: (ctx) => ctx.settlementId,
    },
    col("reference", "string"),
    col("amount", "i64"),
    col("currency", "string"),
    col("status", "string"),
    col("created_at", "timestamp", ["created_at", "createdAt"]),
    col("domain", "string"),
    col("channel", "string"),
    col("gateway_response", "string"),
    col("paid_at", "timestamp", ["paid_at", "paidAt"]),
    col("fees", "i64"),
    col("customer_id", "i64", "customer.id"),
    col("customer_email", "string", "customer.email"),
    col("customer_code", "string", "customer.customer_code"),
    col("authorization_code", "string", "authorization.authorization_code"),
    col("subaccount_code", "string", "subaccount", subaccountCode),
    col("metadata", "json"),
    col("attrs", "json"),
  ],
});
