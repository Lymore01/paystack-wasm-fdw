import { defineResource } from "./types.js";
import { col, writeTransforms } from "./helpers.js";

export const subaccounts = defineResource({
  name: "subaccounts",
  path: "subaccount",
  pushdown: {
    date: {
      field: "created_at",
    },
  },
  columns: [
    col("id", "i64"),
    col("integration", "i64"),
    col("domain", "string"),
    col("subaccount_code", "string"),
    col("business_name", "string"),
    col("description", "string"),
    col("primary_contact_name", "string"),
    col("primary_contact_email", "string"),
    col("primary_contact_phone", "string"),
    col("percentage_charge", "f64"),
    col("settlement_bank", "string"),
    col("bank_id", "i64", ["bank_id", "bank"]),
    // Paystack bank codes (e.g. "058") are write-only for this resource: the
    // API returns bank names / numeric bank IDs, not the code. Supply this
    // column on INSERT/UPDATE to identify the settlement bank.
    col("bank_code", "string"),
    col("account_number", "string"),
    col("account_name", "string"),
    col("currency", "string"),
    col("active", "bool"),
    col("is_verified", "bool"),
    col("settlement_schedule", "string"),
    col("product", "string"),
    col("metadata", "json"),
    col("created_at", "timestamp", ["createdAt", "created_at"]),
    col("updated_at", "timestamp", ["updatedAt", "updated_at"]),
    col("attrs", "json"),
  ],
  write: {
    createPath: "subaccount",
    updatePath: "subaccount/{id}",
    createBody: {
      fields: {
        business_name: "business_name",
        bank_code: "settlement_bank",
        account_number: "account_number",
        percentage_charge: "percentage_charge",
        description: "description",
        primary_contact_email: "primary_contact_email",
        primary_contact_name: "primary_contact_name",
        primary_contact_phone: "primary_contact_phone",
        metadata: "metadata",
      },
      required: [
        "business_name",
        "settlement_bank",
        "account_number",
        "percentage_charge",
      ],
      overrides: {
        bank_code: writeTransforms.text,
        account_number: writeTransforms.text,
        percentage_charge: writeTransforms.number,
        metadata: writeTransforms.json,
      },
    },
    updateBody: {
      fields: {
        business_name: "business_name",
        description: "description",
        bank_code: "bank_code",
        account_number: "account_number",
        active: "active",
        percentage_charge: "percentage_charge",
        primary_contact_email: "primary_contact_email",
        primary_contact_name: "primary_contact_name",
        primary_contact_phone: "primary_contact_phone",
        settlement_schedule: "settlement_schedule",
        metadata: "metadata",
      },
      overrides: {
        bank_code: writeTransforms.text,
        account_number: writeTransforms.text,
        percentage_charge: writeTransforms.number,
        active: writeTransforms.boolean,
        metadata: writeTransforms.json,
      },
    },
  },
});
