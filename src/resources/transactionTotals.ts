import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const transactionTotals = defineResource({
  name: "transaction_totals",
  path: "transaction/totals",
  pushdown: {},
  pagination: false,
  columns: [
    col("total_transactions", "i64"),
    col("unique_customers", "i64"),
    col("total_volume", "i64"),
    col("total_fees", "i64"),
    col("pending_transfers", "i64"),
    col("pending_transfers_amount", "i64"),
    col("successful_transactions", "i64"),
    col("successful_transactions_amount", "i64"),
    col("failed_transactions", "i64"),
    col("failed_transactions_amount", "i64"),
    col("attrs", "json"),
  ],
});
