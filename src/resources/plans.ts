import { defineResource } from "./types.js";
import { col, writeTransforms } from "./helpers.js";

export const plans = defineResource({
  name: "plans",
  path: "plan",
  pushdown: {
    equality: {
      status: "status",
      interval: "interval",
      amount: "amount",
    },
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("id", "i64"),
    col("integration", "i64"),
    col("domain", "string"),
    col("name", "string"),
    col("plan_code", "string"),
    col("description", "string"),
    col("amount", "i64"),
    col("interval", "string"),
    col("status", "string"),
    col("currency", "string"),
    col("send_invoices", "bool"),
    col("send_sms", "bool"),
    col("hosted_page", "bool"),
    col("hosted_page_url", "string"),
    col("hosted_page_summary", "string"),
    col("invoice_limit", "i64"),
    col("subscriptions", "json"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    // Write-only for UPDATE (`update_existing_subscriptions` in the Paystack
    // plan update body); the list/fetch response does not return this field.
    col("update_existing_subscriptions", "bool"),
    col("attrs", "json"),
  ],
  write: {
    createPath: "plan",
    updatePath: "plan/{id}",
    createBody: {
      fields: {
        name: "name",
        amount: "amount",
        interval: "interval",
        description: "description",
        send_invoices: "send_invoices",
        send_sms: "send_sms",
        currency: "currency",
        invoice_limit: "invoice_limit",
      },
      required: ["name", "amount", "interval"],
      overrides: {
        amount: writeTransforms.number,
        invoice_limit: writeTransforms.number,
        send_invoices: writeTransforms.boolean,
        send_sms: writeTransforms.boolean,
      },
    },
    updateBody: {
      fields: {
        name: "name",
        amount: "amount",
        interval: "interval",
        description: "description",
        send_invoices: "send_invoices",
        send_sms: "send_sms",
        currency: "currency",
        invoice_limit: "invoice_limit",
        // Optional write-only column: add it to the foreign table if you want
        // to control `update_existing_subscriptions` during UPDATE.
        update_existing_subscriptions: "update_existing_subscriptions",
      },
      overrides: {
        amount: writeTransforms.number,
        invoice_limit: writeTransforms.number,
        send_invoices: writeTransforms.boolean,
        send_sms: writeTransforms.boolean,
        update_existing_subscriptions: writeTransforms.boolean,
      },
    },
  },
});
