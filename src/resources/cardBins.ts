import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const cardBins = defineResource({
  name: "card_bins",
  path: "decision/bin",
  pagination: false,
  pushdown: {},
  requiredQuals: [
    {
      field: "bin",
      contextKey: "bin",
      message: "Querying 'card_bins' requires a WHERE bin = <first 6 digits> predicate",
    },
  ],
  pathFor: (ctx) => `decision/bin/${encodeURIComponent(ctx.bin ?? "")}`,
  columns: [
    col("bin", "string"),
    col("brand", "string"),
    col("sub_brand", "string"),
    col("country_code", "string"),
    col("country_name", "string"),
    col("card_type", "string"),
    col("bank", "string"),
    col("linked_bank_id", "i64"),
    col("attrs", "json"),
  ],
});
