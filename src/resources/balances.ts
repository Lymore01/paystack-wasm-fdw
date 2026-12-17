import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const balances = defineResource({
  name: "balances",
  path: "balance",
  pushdown: {},
  pagination: false,
  columns: [
    col("currency", "string"),
    col("balance", "i64"),
    col("attrs", "json"),
  ],
});
