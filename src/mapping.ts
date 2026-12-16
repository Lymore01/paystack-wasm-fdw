import type { Cell, Column } from "supabase:wrappers/types@0.1.0";
import {
  toBigInt,
  toBoolean,
  toJsonString,
  toMicros,
  toNumber,
  toText,
} from "./coerce.js";
import type {
  ColumnSpec,
  ResourceDefinition,
  ScanContextLike,
} from "./resources/types.js";

function getPath(item: Record<string, unknown>, path: string): unknown {
  let current: unknown = item;
  for (const part of path.split(".")) {
    if (
      current === null ||
      current === undefined ||
      typeof current !== "object"
    ) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function extract(item: Record<string, unknown>, spec: ColumnSpec): unknown {
  if (!spec.source) {
    return getPath(item, spec.name);
  }
  const paths = Array.isArray(spec.source) ? spec.source : [spec.source];
  for (const path of paths) {
    const value = getPath(item, path);
    if (value !== undefined && value !== null) {
      return value;
    }
  }
  return undefined;
}

function integerCell(
  value: bigint,
  min: bigint,
  max: bigint,
): number | undefined {
  if (value < min || value > max) {
    return undefined;
  }
  return Number(value);
}

function toCell(
  value: unknown,
  spec: ColumnSpec,
  column: Column,
): Cell | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  const target = column.typeOid().tag;

  switch (target) {
    case "bool": {
      const converted = toBoolean(value);
      return converted === undefined ? undefined : { tag: "bool", val: converted };
    }
    case "i64": {
      const converted = toBigInt(value);
      return converted === undefined ? undefined : { tag: "i64", val: converted };
    }
    case "i8": {
      const converted = toBigInt(value);
      if (converted === undefined) return undefined;
      const n = integerCell(converted, BigInt(-128), BigInt(127));
      return n === undefined ? undefined : { tag: "i8", val: n };
    }
    case "i16": {
      const converted = toBigInt(value);
      if (converted === undefined) return undefined;
      const n = integerCell(converted, BigInt(-32768), BigInt(32767));
      return n === undefined ? undefined : { tag: "i16", val: n };
    }
    case "i32": {
      const converted = toBigInt(value);
      if (converted === undefined) return undefined;
      const n = integerCell(
        converted,
        BigInt("-2147483648"),
        BigInt("2147483647"),
      );
      return n === undefined ? undefined : { tag: "i32", val: n };
    }
    case "f32": {
      const converted = toNumber(value);
      return converted === undefined ? undefined : { tag: "f32", val: converted };
    }
    case "f64": {
      const converted = toNumber(value);
      return converted === undefined ? undefined : { tag: "f64", val: converted };
    }
    case "numeric": {
      const converted = toNumber(value);
      return converted === undefined
        ? undefined
        : { tag: "numeric", val: converted };
    }
    case "string": {
      const converted = toText(value);
      return converted === undefined
        ? undefined
        : { tag: "string", val: converted };
    }
    case "timestamp": {
      const converted = toMicros(value);
      return converted === undefined
        ? undefined
        : { tag: "timestamp", val: converted };
    }
    case "timestamptz": {
      const converted = toMicros(value);
      return converted === undefined
        ? undefined
        : { tag: "timestamptz", val: converted };
    }
    case "date": {
      const converted = toMicros(value);
      if (converted === undefined) return undefined;
      return { tag: "date", val: converted / BigInt(1_000_000) };
    }
    case "json": {
      const converted = toJsonString(value);
      return converted === undefined
        ? undefined
        : { tag: "json", val: converted };
    }
    default:
      return undefined;
  }
}

export function buildCell(
  item: Record<string, unknown>,
  column: Column,
  context: ScanContextLike,
  definition: ResourceDefinition,
): Cell | undefined {
  const name = column.name();

  if (name === "attrs" || name === "raw_data") {
    return { tag: "json", val: JSON.stringify(item) };
  }

  const spec = definition.columnMap[name];
  if (!spec) {
    return undefined;
  }

  let value: unknown;
  if (spec.virtual) {
    value = spec.virtual(context);
  } else {
    value = extract(item, spec);
  }

  if (spec.transform) {
    value = spec.transform(value, item);
  }

  return toCell(value, spec, column);
}
