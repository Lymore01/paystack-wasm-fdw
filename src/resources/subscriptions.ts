import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const subscriptions = defineResource({
  name: "subscriptions",
  path: "subscription",
  pushdown: {
    equality: {
      customer_id: "customer",
      plan_id: "plan",
    },
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("id", "i64"),
    col("integration", "i64"),
    col("domain", "string"),
    col("subscription_code", "string"),
    col("status", "string"),
    col("quantity", "i64"),
    col("amount", "i64"),
    col("currency", "string", "plan.currency"),
    col("customer_id", "i64", "customer.id"),
    col("customer_code", "string", "customer.customer_code"),
    col("customer_email", "string", "customer.email"),
    col("plan_id", "i64", "plan.id"),
    col("plan_code", "string", "plan.plan_code"),
    col("plan_name", "string", "plan.name"),
    col("authorization_code", "string", "authorization.authorization_code"),
    col("start", "timestamp"),
    col("next_payment_date", "timestamp", "next_payment_date"),
    col("open_invoice", "string"),
    col("email_token", "string"),
    col("cron_expression", "string"),
    col("easy_cron_id", "string"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
});
