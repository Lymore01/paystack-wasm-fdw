import {
  get,
  post,
  put,
} from "supabase:wrappers/http@0.1.0";
import type {
  Headers,
  Request,
  Response,
} from "supabase:wrappers/http@0.1.0";
import { errorMessage, guestError, truncate } from "./errors.js";

export type QueryParams = Record<string, string | undefined>;

export interface PaystackPayload {
  status?: boolean;
  message?: string;
  data?: unknown;
  meta?: Record<string, unknown>;
  type?: string;
  code?: string;
  [key: string]: unknown;
}

let baseUrl = "https://api.paystack.co";
let headers: Headers = [];

export function configureHttp(apiUrl: string, apiKey: string): void {
  const trimmedUrl = (apiUrl || "").trim();
  baseUrl = (trimmedUrl || "https://api.paystack.co").replace(/\/+$/, "");
  const key = (apiKey || "").trim();
  headers = [
    ["authorization", `Bearer ${key}`],
    ["accept", "application/json"],
    ["content-type", "application/json"],
    ["user-agent", "wrappers-paystack-fdw/0.1.0"],
  ];
}

export function buildQueryString(params: QueryParams): string {
  const parts: string[] = [];
  for (const key of Object.keys(params)) {
    const value = params[key];
    if (value === undefined || value === null || value === "") {
      continue;
    }
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  }
  return parts.join("&");
}

function parseResponse(
  resp: Response,
  method: string,
  path: string,
): PaystackPayload {
  const status = resp.statusCode;

  let payload: unknown;
  try {
    payload = JSON.parse(resp.body);
  } catch {
    if (status < 200 || status >= 300) {
      throw guestError(
        `Paystack HTTP ${status} for ${method} ${path}: ${truncate(resp.body)}`,
      );
    }
    throw guestError(
      `Paystack returned invalid JSON (HTTP ${status}) for ${method} ${path}: ${truncate(resp.body)}`,
    );
  }

  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    throw guestError(
      `Paystack returned an unexpected JSON payload for ${method} ${path}: ${truncate(resp.body)}`,
    );
  }

  const body = payload as PaystackPayload;

  if (status < 200 || status >= 300) {
    const message = body.message || truncate(resp.body);
    const details = [body.type, body.code].filter(Boolean).join(", ");
    throw guestError(
      `Paystack HTTP ${status} for ${method} ${path}: ${message}${details ? ` (${details})` : ""}`,
    );
  }

  if (body.status === false) {
    const details = [body.type, body.code].filter(Boolean).join(", ");
    const nextStep =
      body.meta && typeof body.meta === "object"
        ? (body.meta.next_step ?? body.meta.nextStep)
        : undefined;
    const suffix = nextStep ? ` Next step: ${String(nextStep)}` : "";
    throw guestError(
      `Paystack API rejected ${method} ${path}: ${body.message || "unknown error"}${details ? ` (${details})` : ""}${suffix}`,
    );
  }

  return body;
}

function request(
  method: "get" | "post" | "put",
  path: string,
  query: QueryParams,
  body: string,
): PaystackPayload {
  const normalizedPath = path.replace(/^\/+/, "");
  const queryString = buildQueryString(query);
  const url = `${baseUrl}/${normalizedPath}${queryString ? `?${queryString}` : ""}`;

  const req: Request = {
    method: { tag: method },
    url,
    headers,
    body,
  };

  let resp: Response;
  try {
    if (method === "get") {
      resp = get(req);
    } else if (method === "post") {
      resp = post(req);
    } else {
      resp = put(req);
    }
  } catch (error) {
    throw guestError(
      `Paystack request failed for ${method.toUpperCase()} ${normalizedPath}: ${errorMessage(error)}`,
    );
  }

  return parseResponse(resp, method.toUpperCase(), normalizedPath);
}

export function apiGet(path: string, query: QueryParams = {}): PaystackPayload {
  return request("get", path, query, "");
}

export function apiPost(
  path: string,
  body: Record<string, unknown>,
): PaystackPayload {
  return request("post", path, {}, JSON.stringify(body));
}

export function apiPut(
  path: string,
  body: Record<string, unknown>,
): PaystackPayload {
  return request("put", path, {}, JSON.stringify(body));
}

export function encodePathSegment(value: string): string {
  return encodeURIComponent(value);
}
