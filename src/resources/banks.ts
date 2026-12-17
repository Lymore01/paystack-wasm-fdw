import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const banks = defineResource({
  name: "banks",
  path: "bank",
  pushdown: {
    equality: {
      country: "country",
      currency: "currency",
      type: "type",
      gateway: "gateway",
      pay_with_bank: "pay_with_bank",
      pay_with_bank_transfer: "pay_with_bank_transfer",
      available_for_direct_debit: "available_for_direct_debit",
      enabled_for_verification: "enabled_for_verification",
    },
  },
  columns: [
    col("id", "i64"),
    col("name", "string"),
    col("slug", "string"),
    col("code", "string"),
    col("longcode", "string"),
    col("gateway", "string"),
    col("pay_with_bank", "bool"),
    col("active", "bool"),
    col("is_deleted", "bool"),
    col("country", "string"),
    col("currency", "string"),
    col("type", "string"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
