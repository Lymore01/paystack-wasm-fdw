import type { Cell, Qual } from "supabase:wrappers/types@0.1.0";
import { formatMicros, toMicros } from "./coerce.js";
import type { PushdownConfig } from "./resources/types.js";

function dateOperator(operator: string): boolean {
  return (
    operator === "=" ||
    operator === ">" ||
    operator === ">=" ||
    operator === "<" ||
    operator === "<="
  );
}

function cellToParam(cell: Cell): string | undefined {
  switch (cell.tag) {
    case "string":
      return cell.val;
    case "bool":
      return cell.val ? "true" : "false";
    case "i8":
    case "i16":
    case "i32":
    case "i64":
      return cell.val.toString();
    case "f32":
    case "f64":
    case "numeric":
      return String(cell.val);
    case "date":
      return formatMicros(cell.val * BigInt(1_000_000));
    case "timestamp":
    case "timestamptz":
      return formatMicros(cell.val);
    case "json":
      return undefined;
    default:
      return undefined;
  }
}

function cellToMicros(cell: Cell): bigint | undefined {
  switch (cell.tag) {
    case "timestamp":
    case "timestamptz":
      return cell.val;
    case "date":
      return cell.val * BigInt(1_000_000);
    case "string":
      return toMicros(cell.val);
    default:
      return undefined;
  }
}

/**
 * Translate safe, ANDed SQL quals into Paystack list-endpoint query
 * parameters.
 *
 * - `col = value` is pushed when the endpoint documents an equality filter.
 * - Date-range operators on the configured date column become `from`/`to`.
 *   `>` / `>=` map to `from` and `<` / `<=` map to `to`; the API bounds are
 *   inclusive, so the pushed range is always a superset of the SQL predicate
 *   and PostgreSQL rechecks the exact SQL condition locally.
 * - OR quals, IN arrays (as arrays), and unknown columns are left for local
 *   evaluation.
 */
export function buildPushdownParams(
  quals: Qual[],
  config: PushdownConfig,
): Record<string, string> {
  const params: Record<string, string> = {};
  let lower: bigint | undefined;
  let upper: bigint | undefined;

  for (const qual of quals) {
    if (qual.useOr()) {
      continue;
    }

    const field = qual.field();
    const operator = qual.operator();
    const value = qual.value();
    if (value.tag !== "cell") {
      continue;
    }

    const cell = value.val;

    const equality = config.equality?.[field];
    if (equality !== undefined && operator === "=") {
      const param = typeof equality === "string" ? equality : equality.param;
      const accepts =
        typeof equality === "string" ? undefined : equality.accepts;
      const rendered = cellToParam(cell);
      if (
        rendered !== undefined &&
        rendered !== "" &&
        (accepts === undefined || accepts(rendered))
      ) {
        params[param] = rendered;
      }
      continue;
    }

    if (config.date && field === config.date.field && dateOperator(operator)) {
      const micros = cellToMicros(cell);
      if (micros === undefined) {
        continue;
      }

      if (operator === "=") {
        lower = micros;
        upper = micros;
      } else if (operator === ">" || operator === ">=") {
        lower = lower === undefined || micros > lower ? micros : lower;
      } else if (operator === "<" || operator === "<=") {
        upper = upper === undefined || micros < upper ? micros : upper;
      }
    }
  }

  if (config.date) {
    if (lower !== undefined && upper !== undefined && lower > upper) {
      // The SQL predicate is unsatisfiable. Keep the outbound range valid so
      // Paystack does not reject it, and let PostgreSQL filter the rows.
      upper = lower;
    }

    if (lower !== undefined) {
      const rendered = formatMicros(lower);
      if (rendered !== undefined) {
        params[config.date.fromParam ?? "from"] = rendered;
      }
    }
    if (upper !== undefined) {
      const rendered = formatMicros(upper);
      if (rendered !== undefined) {
        params[config.date.toParam ?? "to"] = rendered;
      }
    }
  }

  return params;
}

export function extractEqualityValue(
  quals: Qual[],
  field: string,
): string | undefined {
  let result: string | undefined;
  for (const qual of quals) {
    if (qual.useOr() || qual.field() !== field || qual.operator() !== "=") {
      continue;
    }
    const value = qual.value();
    if (value.tag !== "cell") {
      continue;
    }
    const cell = value.val;
    if (cell.tag === "i64" || cell.tag === "i32" || cell.tag === "i16" || cell.tag === "i8") {
      result = cell.val.toString();
    } else if (cell.tag === "numeric" || cell.tag === "f64" || cell.tag === "f32") {
      if (Number.isFinite(cell.val) && Number.isInteger(cell.val)) {
        result = String(cell.val);
      }
    } else if (cell.tag === "string" && cell.val.trim() !== "") {
      result = cell.val.trim();
    }
  }
  return result;
}
