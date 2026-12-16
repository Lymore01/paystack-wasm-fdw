export type ColumnKind =
  | "string"
  | "i64"
  | "f64"
  | "bool"
  | "timestamp"
  | "json";

export interface ScanContextLike {
  settlementId?: string;
}

export interface ColumnSpec {
  name: string;
  kind: ColumnKind;
  /**
   * One or more source paths in the Paystack JSON item. Dotted paths traverse
   * nested objects. When omitted the column name is used.
   */
  source?: string | string[];
  transform?: (
    value: unknown,
    item: Record<string, unknown>,
  ) => unknown;
  /**
   * Virtual columns are computed from scan state instead of the API payload
   * (for example `settlement_id` on `settlement_transactions`).
   */
  virtual?: (ctx: ScanContextLike) => unknown;
}

export interface DatePushdown {
  /** SQL column name that maps to Paystack's `from` / `to` range. */
  field: string;
  fromParam?: string;
  toParam?: string;
}

export interface PushdownConfig {
  /** SQL column name -> Paystack query parameter name for equality filters. */
  equality?: Record<string, string>;
  date?: DatePushdown;
}

export interface BodyMapping {
  /** SQL column name -> Paystack JSON body field name. */
  fields: Record<string, string>;
  /** Paystack body fields that must be present. */
  required?: string[];
  /** Optional value coercion by SQL column name. */
  overrides?: Record<string, (value: unknown) => unknown>;
}

export interface WriteConfig {
  createPath: string;
  updatePath?: string;
  createBody: BodyMapping;
  updateBody?: BodyMapping;
}

export interface ResourceDefinition {
  name: string;
  path: string;
  columns: ColumnSpec[];
  columnMap: Record<string, ColumnSpec>;
  pushdown: PushdownConfig;
  requiresSettlementId?: boolean;
  pathFor?: (settlementId: string | undefined) => string;
  write?: WriteConfig;
}

export function defineResource(
  definition: Omit<ResourceDefinition, "columnMap">,
): ResourceDefinition {
  const columnMap: Record<string, ColumnSpec> = {};
  for (const column of definition.columns) {
    columnMap[column.name] = column;
  }
  return { ...definition, columnMap };
}
