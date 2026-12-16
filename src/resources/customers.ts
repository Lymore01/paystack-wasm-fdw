import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const customers = defineResource({
  name: "customers",
  path: "customer",
  pushdown: {
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("id", "i64"),
    col("integration", "i64"),
    col("domain", "string"),
    col("first_name", "string"),
    col("last_name", "string"),
    col("email", "string"),
    col("phone", "string"),
    col("customer_code", "string"),
    col("risk_action", "string"),
    col("metadata", "json"),
    col("identified", "bool"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
