import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const disputes = defineResource({
  name: "disputes",
  path: "dispute",
  pushdown: {
    equality: {
      status: "status",
      transaction_id: "transaction",
    },
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("id", "i64"),
    col("refund_amount", "i64"),
    col("currency", "string"),
    col("status", "string"),
    col("resolution", "string"),
    col("domain", "string"),
    col("transaction_id", "i64", "transaction.id"),
    col("transaction_reference", "string", [
      "transaction.reference",
      "transaction_reference",
    ]),
    col("category", "string"),
    col("customer_id", "i64", "customer.id"),
    col("customer_email", "string", "customer.email"),
    col("customer_code", "string", "customer.customer_code"),
    col("bin", "string"),
    col("last4", "string"),
    col("due_at", "timestamp", ["dueAt", "due_at"]),
    col("resolved_at", "timestamp", ["resolvedAt", "resolved_at"]),
    col("evidence", "json"),
    col("attachments", "json"),
    col("note", "string"),
    col("history", "json"),
    col("messages", "json"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
