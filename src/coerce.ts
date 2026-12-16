import {
  epochMsToRfc3339,
  parseFromRfc3339,
} from "supabase:wrappers/time@0.1.0";

/**
 * Convert a Paystack/JSON value to a PostgreSQL bigint. Returns `undefined`
 * for values that cannot be represented safely, rather than throwing a type
 * error inside the guest.
 */
export function toBigInt(value: unknown): bigint | undefined {
  if (typeof value === "bigint") {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return undefined;
    }
    return BigInt(Math.trunc(value));
  }
  if (typeof value === "string") {
    const text = value.trim();
    if (!/^[+-]?\d+$/.test(text)) {
      return undefined;
    }
    try {
      return BigInt(text);
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function toNumber(value: unknown): number | undefined {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === "bigint") {
    return Number(value);
  }
  if (typeof value === "string") {
    const text = value.trim();
    if (text === "") {
      return undefined;
    }
    const parsed = Number(text);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

export function toBoolean(value: unknown): boolean | undefined {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return undefined;
    }
    return value !== 0;
  }
  if (typeof value === "string") {
    const text = value.trim().toLowerCase();
    if (text === "true" || text === "1" || text === "yes" || text === "on") {
      return true;
    }
    if (text === "false" || text === "0" || text === "no" || text === "off") {
      return false;
    }
  }
  return undefined;
}

export function toText(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value;
  }
  if (
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "bigint"
  ) {
    return String(value);
  }
  if (value === null || value === undefined) {
    return undefined;
  }
  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
}

/**
 * Convert an RFC3339 string (or an epoch-seconds number) into microseconds
 * since the Unix epoch, which is the unit used by `supabase:wrappers/types`.
 */
export function toMicros(value: unknown): bigint | undefined {
  if (typeof value === "bigint") {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return undefined;
    }
    // Paystack exposes `start` as epoch seconds; numeric timestamps are
    // treated as seconds for consistency.
    return BigInt(Math.trunc(value * 1_000_000));
  }
  if (typeof value === "string") {
    const text = value.trim();
    if (text === "") {
      return undefined;
    }
    if (/^\d+$/.test(text)) {
      return BigInt(text) * BigInt(1_000_000);
    }
    try {
      return parseFromRfc3339(text);
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function formatMicros(micros: bigint): string | undefined {
  try {
    return epochMsToRfc3339(micros).replace("+00:00", "Z");
  } catch {
    return undefined;
  }
}

export function epochSecondsToMicros(value: unknown): unknown {
  if (typeof value === "number" && Number.isFinite(value)) {
    return BigInt(Math.trunc(value * 1_000_000));
  }
  if (typeof value === "string") {
    const text = value.trim();
    if (/^\d+$/.test(text)) {
      return BigInt(text) * BigInt(1_000_000);
    }
  }
  return value;
}

/**
 * Normalise a JSON-ish value to a JSON string suitable for a `jsonb` cell.
 * Paystack sometimes returns `metadata` / `attachments` as a JSON string and
 * sometimes as an object, so both forms are accepted.
 */
export function toJsonString(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return "null";
  }
  if (typeof value === "string") {
    const text = value.trim();
    if (text === "") {
      return undefined;
    }
    try {
      JSON.parse(text);
      return text;
    } catch {
      return JSON.stringify(value);
    }
  }
  if (typeof value === "bigint") {
    return JSON.stringify(value.toString());
  }
  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
}

/**
 * Convert a value to the string form Paystack expects for stringified JSON
 * request body fields (for example subaccount `metadata`).
 */
export function toJsonBodyString(value: unknown): unknown {
  const json = toJsonString(value);
  return json === undefined ? undefined : json;
}
