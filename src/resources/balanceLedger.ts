import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const balanceLedger = defineResource({
  name: "balance_ledger",
  path: "balance/ledger",
  pushdown: {
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("integration", "i64"),
    col("domain", "string"),
    col("balance", "i64"),
    col("currency", "string"),
    col("difference", "i64"),
    col("reason", "string"),
    col("reference", "string"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
