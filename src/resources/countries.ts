import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const countries = defineResource({
  name: "countries",
  path: "country",
  pushdown: {},
  pagination: false,
  columns: [
    col("id", "i64"),
    col("name", "string"),
    col("iso_code", "string"),
    col("default_currency_code", "string"),
    col("integration_defaults", "json"),
    col("relationships", "json"),
    col("attrs", "json"),
  ],
});
