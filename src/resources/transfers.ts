import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const transfers = defineResource({
  name: "transfers",
  path: "transfer",
  pushdown: {
    equality: {
      recipient_id: "recipient",
      status: "status",
    },
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("id", "i64"),
    col("integration", "i64"),
    col("domain", "string"),
    col("amount", "i64"),
    col("currency", "string"),
    col("source", "string"),
    col("source_details", "json"),
    col("reason", "string"),
    col("status", "string"),
    col("transfer_code", "string"),
    col("reference", "string"),
    col("recipient_id", "i64", "recipient.id"),
    col("recipient_code", "string", "recipient.recipient_code"),
    col("recipient_name", "string", "recipient.name"),
    col("recipient_type", "string", "recipient.type"),
    col("recipient_details", "json", "recipient.details"),
    col("failures", "json"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
