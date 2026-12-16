import { defineResource } from "./types.js";
import { col, subaccountCode } from "./helpers.js";

export const settlements = defineResource({
  name: "settlements",
  path: "settlement",
  pushdown: {
    equality: {
      status: "status",
      subaccount: "subaccount",
      subaccount_code: "subaccount",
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
