import type { Cell, Context, Row } from "supabase:wrappers/types@0.1.0";
import { guestError } from "./errors.js";
import { apiPost, apiPut, encodePathSegment } from "./http.js";
import {
  getResource,
  resourceNames,
  type ResourceDefinition,
} from "./resources/index.js";
import type { BodyMapping } from "./resources/types.js";

interface ModifyState {
  definition: ResourceDefinition;
}

let modifyState: ModifyState | undefined;

function resolveDefinition(ctx: Context): ResourceDefinition {
  const tableOptions = ctx.getOptions({ tag: "table" });
  const resourceName =
    tableOptions.get("resource") ??
    tableOptions.get("object") ??
    "settlements";
  const definition = getResource(resourceName);
  if (!definition) {
    throw guestError(
      `Unknown resource '${resourceName}'. Supported resources: ${resourceNames().join(", ")}`,
    );
  }
  return definition;
}

function cellToInput(cell: Cell): unknown {
  switch (cell.tag) {
    case "bool":
      return cell.val;
    case "i8":
    case "i16":
    case "i32":
    case "f32":
    case "f64":
    case "i64":
    case "numeric":
      return cell.val;
    case "string":
      return cell.val;
    case "date":
    case "timestamp":
    case "timestamptz":
      return cell.val;
    case "json":
      return cell.val;
  }
}

function sqlColumnForRequired(
  mapping: BodyMapping,
  apiField: string,
): string {
  for (const [sqlColumn, field] of Object.entries(mapping.fields)) {
    if (field === apiField) {
      return sqlColumn;
    }
  }
  return apiField;
}

function collectBody(
  row: Row,
  mapping: BodyMapping,
  operation: string,
  resourceName: string,
): Record<string, unknown> {
  const cols = row.cols();
  const cells = row.cells();
  const cellsByColumn = new Map<string, Cell | undefined>();
  for (let index = 0; index < cols.length; index += 1) {
    cellsByColumn.set(cols[index], cells[index]);
  }

  const body: Record<string, unknown> = {};
  for (const [sqlColumn, apiField] of Object.entries(mapping.fields)) {
    const cell = cellsByColumn.get(sqlColumn);
    if (cell === undefined || cell === null) {
      continue;
    }

    let value = cellToInput(cell);
    const override = mapping.overrides?.[sqlColumn];
    if (override) {
      value = override(value);
    }

    // Omitted/NULL optional SQL columns are not sent to Paystack.
    if (value === undefined || value === null) {
      continue;
    }
    body[apiField] = value;
  }

  for (const requiredField of mapping.required ?? []) {
    if (body[requiredField] === undefined) {
      const sqlColumn = sqlColumnForRequired(mapping, requiredField);
      throw guestError(
        `${operation} on '${resourceName}' requires a non-NULL value for column '${sqlColumn}'`,
      );
    }
  }

  return body;
}

function rowIdToString(rowid: Cell): string {
  switch (rowid.tag) {
    case "i8":
    case "i16":
    case "i32":
    case "f32":
    case "f64":
    case "numeric":
      return String(rowid.val);
    case "i64":
      return rowid.val.toString();
    case "string": {
      const text = rowid.val.trim();
      if (text === "") {
        throw guestError("UPDATE row identifier is empty");
      }
      return text;
    }
    default:
      throw guestError(
        `UPDATE row identifier must be a number or text, received '${rowid.tag}'`,
      );
  }
}

export function beginModify(ctx: Context): void {
  const definition = resolveDefinition(ctx);
  if (!definition.write) {
    throw guestError(
      `Resource '${definition.name}' is read-only. Writable resources: subaccounts, plans, refunds`,
    );
  }
  modifyState = { definition };
}

export function insert(_ctx: Context, row: Row): void {
  const state = modifyState;
  if (!state) {
    throw guestError("insert called before beginModify");
  }

  const write = state.definition.write;
  if (!write) {
    throw guestError(`Resource '${state.definition.name}' is read-only`);
  }

  const body = collectBody(
    row,
    write.createBody,
    "INSERT",
    state.definition.name,
  );
  apiPost(write.createPath, body);
}

export function update(_ctx: Context, rowid: Cell, newRow: Row): void {
  const state = modifyState;
  if (!state) {
    throw guestError("update called before beginModify");
  }

  const { definition } = state;
  const write = definition.write;
  if (!write || !write.updatePath || !write.updateBody) {
    const detail =
      definition.name === "refunds"
        ? " Paystack exposes only POST /refund and has no refund update endpoint."
        : "";
    throw guestError(`UPDATE is not supported for resource '${definition.name}'.${detail}`);
  }

  const id = rowIdToString(rowid);
  const body = collectBody(
    newRow,
    write.updateBody,
    "UPDATE",
    definition.name,
  );
  if (Object.keys(body).length === 0) {
    throw guestError(
      `UPDATE on '${definition.name}' did not include any writable column values`,
    );
  }

  const path = write.updatePath.replace("{id}", encodePathSegment(id));
  apiPut(path, body);
}

export function deleteRow(_ctx: Context, _rowid: Cell): void {
  const name = modifyState?.definition.name ?? "this foreign table";
  throw guestError(`DELETE is not supported for '${name}'`);
}

export function endModify(_ctx: Context): void {
  modifyState = undefined;
}
