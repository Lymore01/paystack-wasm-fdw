import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const dedicatedAccounts = defineResource({
  name: "dedicated_accounts",
  path: "dedicated_account",
  pushdown: {
    equality: {
      customer_id: "customer",
      active: "active",
      currency: "currency",
      bank: "bank",
    },
  },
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
