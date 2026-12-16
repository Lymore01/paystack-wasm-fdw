import { getVaultSecret } from "supabase:wrappers/utils@0.1.0";
import type { Cell, Context, Row } from "supabase:wrappers/types@0.1.0";
import { configureHttp } from "./http.js";
import {
  beginModify,
  deleteRow,
  endModify,
  insert,
  update,
} from "./modify.js";
import {
  beginScan as beginResourceScan,
  endScan as endResourceScan,
  iterScan as iterResourceScan,
} from "./scan.js";

export const routines = {
  hostVersionRequirement(): string {
    return "^0.1.0";
  },

  init(ctx: Context): void {
    const serverOpts = ctx.getOptions({ tag: "server" });
    const apiUrl = serverOpts.requireOr("api_url", "https://api.paystack.co");

    // Supports either a direct `api_key` option for plain local Postgres or
    // `api_key_id` resolved from Supabase Vault.
    const directKey = serverOpts.get("api_key");
    let apiKey = directKey;
    if (apiKey === undefined || apiKey.trim() === "") {
      const apiKeyId = serverOpts.require("api_key_id");
      apiKey = getVaultSecret(apiKeyId) ?? "";
    }

    configureHttp(apiUrl, apiKey);
  },

  beginScan(ctx: Context): void {
    beginResourceScan(ctx);
  },

  iterScan(ctx: Context, row: Row): number | undefined {
    return iterResourceScan(ctx, row);
  },

  reScan(ctx: Context): void {
    beginResourceScan(ctx);
  },

  endScan(_ctx: Context): void {
    endResourceScan();
  },

  beginModify(ctx: Context): void {
    beginModify(ctx);
  },

  insert(ctx: Context, row: Row): void {
    insert(ctx, row);
  },

  update(ctx: Context, rowid: Cell, newRow: Row): void {
    update(ctx, rowid, newRow);
  },

  delete(ctx: Context, rowid: Cell): void {
    deleteRow(ctx, rowid);
  },

  endModify(ctx: Context): void {
    endModify(ctx);
  },
};
