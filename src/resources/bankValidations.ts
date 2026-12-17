import { defineResource } from "./types.js";
import { col } from "./helpers.js";

const validationFields = {
  account_name: "account_name",
  account_number: "account_number",
  account_type: "account_type",
  bank_code: "bank_code",
  country_code: "country_code",
  document_type: "document_type",
  document_number: "document_number",
};

export const bankValidations = defineResource({
  name: "bank_validations",
  path: "bank/validate",
  scanMethod: "post",
  pagination: false,
  pushdown: {
    equality: Object.fromEntries(
      Object.entries(validationFields).map(([field]) => [field, field]),
    ),
  },
  scanBody: {
    fields: validationFields,
    required: [
      "account_name",
      "account_number",
      "account_type",
      "bank_code",
      "country_code",
    ],
  },
  columns: [
    {
      name: "account_name",
      kind: "string",
      virtual: (ctx) => ctx.lookupValues?.account_name,
    },
    {
      name: "account_number",
      kind: "string",
      virtual: (ctx) => ctx.lookupValues?.account_number,
    },
    {
      name: "account_type",
      kind: "string",
      virtual: (ctx) => ctx.lookupValues?.account_type,
    },
    {
      name: "bank_code",
      kind: "string",
      virtual: (ctx) => ctx.lookupValues?.bank_code,
    },
    {
      name: "country_code",
      kind: "string",
      virtual: (ctx) => ctx.lookupValues?.country_code,
    },
    {
      name: "document_type",
      kind: "string",
      virtual: (ctx) => ctx.lookupValues?.document_type,
    },
    {
      name: "document_number",
      kind: "string",
      virtual: (ctx) => ctx.lookupValues?.document_number,
    },
    col("account_accepts_debits", "bool", "accountAcceptsDebits"),
    col("account_accepts_credits", "bool", "accountAcceptsCredits"),
    col("account_holder_match", "bool", "accountHolderMatch"),
    col("account_open_for_more_than_three_months", "bool", "accountOpenForMoreThanThreeMonths"),
    col("account_open", "bool", "accountOpen"),
    col("verified", "bool"),
    col("verification_message", "string", "verificationMessage"),
    col("attrs", "json"),
  ],
});
