import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const splitDetails = defineResource({
  name: "split_details",
  path: "split",
  pagination: false,
  pushdown: {},
  requiredQuals: [
    {
      field: "id",
      contextKey: "splitId",
      message: "Querying 'split_details' requires a WHERE id = <id> predicate",
    },
  ],
  pathFor: (ctx) => `split/${encodeURIComponent(ctx.splitId ?? "")}`,
  columns: [
    col("id", "i64"),
    col("name", "string"),
    col("type", "string"),
    col("currency", "string"),
    col("integration", "i64"),
    col("domain", "string"),
    col("split_code", "string"),
    col("active", "bool"),
    col("bearer_type", "string"),
    col("bearer_subaccount", "string"),
    col("is_dynamic", "bool"),
    col("subaccounts", "json"),
    col("total_subaccounts", "i64"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
