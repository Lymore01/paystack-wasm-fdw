import { defineResource } from "./types.js";
import { col, subaccountCode } from "./helpers.js";

export const transactions = defineResource({
  name: "transactions",
  path: "transaction",
  pushdown: {
    equality: {
      status: "status",
      customer_id: "customer",
      amount: "amount",
    },
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("id", "i64"),
    col("domain", "string"),
    col("status", "string"),
    col("reference", "string"),
    col("amount", "i64"),
    col("currency", "string"),
    col("channel", "string"),
    col("gateway_response", "string"),
    col("message", "string"),
    col("paid_at", "timestamp", ["paid_at", "paidAt"]),
    col("created_at", "timestamp", ["created_at", "createdAt"]),
    col("fees", "i64"),
    col("requested_amount", "i64"),
    col("customer_id", "i64", "customer.id"),
    col("customer_email", "string", "customer.email"),
    col("customer_code", "string", "customer.customer_code"),
    col("authorization_code", "string", "authorization.authorization_code"),
    col("bin", "string", "authorization.bin"),
    col("last4", "string", "authorization.last4"),
    col("card_type", "string", "authorization.card_type"),
    col("bank", "string", "authorization.bank"),
    col("brand", "string", "authorization.brand"),
    col("exp_month", "string", "authorization.exp_month"),
    col("exp_year", "string", "authorization.exp_year"),
    col("plan_code", "string", "plan.plan_code"),
    col("subaccount_code", "string", "subaccount", subaccountCode),
    col("order_id", "i64"),
    col("ip_address", "string"),
    col("metadata", "json"),
    col("attrs", "json"),
  ],
});
