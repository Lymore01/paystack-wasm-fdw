import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const transferRecipients = defineResource({
  name: "transfer_recipients",
  path: "transferrecipient",
  pushdown: {
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("id", "i64"),
    col("integration", "i64"),
    col("domain", "string"),
    col("type", "string"),
    col("currency", "string"),
    col("name", "string"),
    col("description", "string"),
    col("recipient_code", "string"),
    col("active", "bool"),
    col("details", "json"),
    col("account_number", "string", "details.account_number"),
    col("account_name", "string", "details.account_name"),
    col("bank_code", "string", "details.bank_code"),
    col("bank_name", "string", "details.bank_name"),
    col("metadata", "json"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
