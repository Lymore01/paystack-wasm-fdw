import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const dedicatedAccountDetails = defineResource({
  name: "dedicated_account_details",
  path: "dedicated_account",
  pagination: false,
  pushdown: {},
  requiredQuals: [
    {
      field: "id",
      contextKey: "dedicatedAccountId",
      message: "Querying 'dedicated_account_details' requires a WHERE id = <id> predicate",
    },
  ],
  pathFor: (ctx) =>
    `dedicated_account/${encodeURIComponent(ctx.dedicatedAccountId ?? "")}`,
  columns: [
    col("id", "i64"),
    col("customer_id", "i64", "customer.id"),
    col("customer_email", "string", "customer.email"),
    col("customer_code", "string", "customer.customer_code"),
    col("account_name", "string", "account_name"),
    col("account_number", "string", "account_number"),
    col("bank_name", "string", "bank.name"),
    col("bank_id", "i64", "bank.id"),
    col("bank_slug", "string", "bank.slug"),
    col("bank_code", "string", "bank.code"),
    col("active", "bool"),
    col("assigned", "bool"),
    col("currency", "string"),
    col("assignment", "json"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
