import { defineResource } from "./types.js";
import { col } from "./helpers.js";

export const bankResolutions = defineResource({
  name: "bank_resolutions",
  path: "bank/resolve",
  pagination: false,
  pushdown: {
    equality: {
      account_number: "account_number",
      bank_code: "bank_code",
    },
  },
  requiredParams: [
    {
      field: "account_number",
      param: "account_number",
      message: "Querying 'bank_resolutions' requires account_number = <number>",
    },
    {
      field: "bank_code",
      param: "bank_code",
      message: "Querying 'bank_resolutions' requires bank_code = <code>",
    },
  ],
  columns: [
    col("account_number", "string"),
    {
      name: "bank_code",
      kind: "string",
      virtual: (ctx) => ctx.lookupValues?.bank_code,
    },
    col("account_name", "string"),
    col("attrs", "json"),
  ],
});
