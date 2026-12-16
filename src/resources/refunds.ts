import { defineResource } from "./types.js";
import { col, settlementRef, writeTransforms } from "./helpers.js";

export const refunds = defineResource({
  name: "refunds",
  path: "refund",
  pushdown: {
    equality: {
      transaction: "transaction",
      currency: "currency",
    },
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("id", "i64"),
    col("integration", "i64"),
    col("domain", "string"),
    col("transaction", "i64"),
    col("dispute", "i64"),
    col("settlement", "string", "settlement", settlementRef),
    col("amount", "i64"),
    col("deducted_amount", "i64"),
    col("currency", "string"),
    col("channel", "string"),
    col("fully_deducted", "bool"),
    col("refunded_by", "string"),
    col("refunded_at", "timestamp", "refunded_at"),
    col("expected_at", "timestamp", "expected_at"),
    col("customer_note", "string"),
    col("merchant_note", "string"),
    col("status", "string"),
    col("created_at", "timestamp", ["created_at", "createdAt"]),
    col("updated_at", "timestamp", ["updated_at", "updatedAt"]),
    col("attrs", "json"),
  ],
  write: {
    // Paystack exposes only POST /refund (create); there is no update endpoint
    // for refunds, so UPDATE is rejected with a clear error.
    createPath: "refund",
    createBody: {
      fields: {
        transaction: "transaction",
        amount: "amount",
        currency: "currency",
        customer_note: "customer_note",
        merchant_note: "merchant_note",
      },
      required: ["transaction"],
      overrides: {
        transaction: writeTransforms.text,
        amount: writeTransforms.number,
      },
    },
  },
});
