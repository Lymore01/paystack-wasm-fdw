import { defineResource } from "./types.js";
import { col, numericId, subaccountCode } from "./helpers.js";

export const settlements = defineResource({
  name: "settlements",
  path: "settlement",
  pushdown: {
    equality: {
      status: "status",
      // Paystack's `subaccount` filter takes a numeric subaccount ID, but both
      // SQL columns store the `ACCT_...` code returned by the API. Only push
      // numeric values; otherwise PostgreSQL filters the returned rows locally.
      subaccount: { param: "subaccount", accepts: numericId },
      subaccount_code: { param: "subaccount", accepts: numericId },
    },
    date: {
      field: "settlement_date",
    },
  },
  columns: [
    col("id", "i64"),
    col("domain", "string"),
    col("status", "string"),
    col("currency", "string"),
    col("total_amount", "i64"),
    col("effective_amount", "i64"),
    col("total_fees", "i64"),
    col("total_processed", "i64"),
    col("subaccount", "string", "subaccount", subaccountCode),
    col("subaccount_code", "string", "subaccount", subaccountCode),
    col("settlement_date", "timestamp"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("integration", "i64"),
    col("deductions", "i64"),
    col("settled_by", "string"),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
