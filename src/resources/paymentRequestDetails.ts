import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const paymentRequestDetails = defineResource({
  name: "payment_request_details",
  path: "paymentrequest",
  pagination: false,
  pushdown: {},
  requiredQuals: [
    {
      field: "id",
      contextKey: "paymentRequestId",
      message: "Querying 'payment_request_details' requires a WHERE id = <id> predicate",
    },
  ],
  pathFor: (ctx) => `paymentrequest/${encodeURIComponent(ctx.paymentRequestId ?? "")}`,
  columns: [
    col("id", "i64"),
    col("domain", "string"),
    col("amount", "i64"),
    col("currency", "string"),
    col("due_date", "timestamp", ["due_date", "dueDate"]),
    col("has_invoice", "bool"),
    col("invoice_number", "string"),
    col("description", "string"),
    col("line_items", "json"),
    col("tax", "json"),
    col("request_code", "string"),
    col("status", "string"),
    col("paid", "bool"),
    col("paid_at", "timestamp", ["paid_at", "paidAt"]),
    col("customer_id", "i64", "customer.id"),
    col("customer_email", "string", "customer.email"),
    col("metadata", "json"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
