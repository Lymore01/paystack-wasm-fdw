import {
  epochSecondsToMicros,
  toBoolean,
  toJsonBodyString,
  toNumber,
  toText,
} from "../coerce.js";
import type { ColumnKind, ColumnSpec } from "./types.js";

/**
 * True when the value is a plain decimal integer. Several Paystack list
 * endpoints take a numeric ID for a filter (for example settlements'
 * `subaccount`), while the matching SQL column stores an `ACCT_...` code.
 * Pushdown must not forward codes to those parameters: Paystack would match
 * nothing, so the filter is left to PostgreSQL's local recheck instead.
 */
export function numericId(value: string): boolean {
  return /^\d+$/.test(value);
}

export function col(
  name: string,
  kind: ColumnKind,
  source?: string | string[],
  transform?: (value: unknown, item: Record<string, unknown>) => unknown,
): ColumnSpec {
  return { name, kind, source, transform };
}

/**
 * Paystack occasionally returns `subaccount` as an object and sometimes as a
 * string. Normalise to the subaccount code.
 */
export function subaccountCode(value: unknown): unknown {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    return record.subaccount_code ?? record.code ?? undefined;
  }
  return value;
}

/**
 * `settlement` on a refund is either null or an object. Expose its identifier
 * as text rather than leaking "[object Object]".
 */
export function settlementRef(value: unknown): unknown {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    return record.id ?? record.settlement_code ?? record.code ?? undefined;
  }
  return value;
}

export const writeTransforms = {
  text: (value: unknown): unknown => toText(value),
  number: (value: unknown): unknown => toNumber(value),
  boolean: (value: unknown): unknown => toBoolean(value),
  json: (value: unknown): unknown => toJsonBodyString(value),
  epochSeconds: (value: unknown): unknown => epochSecondsToMicros(value),
};
