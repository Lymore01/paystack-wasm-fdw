export type ColumnKind =
  | "string"
  | "i64"
  | "f64"
  | "bool"
  | "timestamp"
  | "json";

export interface ScanContextLike {
  settlementId?: string;
  transactionId?: string;
  splitId?: string;
  paymentRequestId?: string;
  dedicatedAccountId?: string;
  bin?: string;
  lookupValues?: Record<string, string>;
}

export type PathContextKey =
  | "settlementId"
  | "transactionId"
  | "splitId"
  | "paymentRequestId"
  | "dedicatedAccountId"
  | "bin";

export interface RequiredQual {
  field: string;
  contextKey: PathContextKey;
  message: string;
}

export interface RequiredParam {
  field: string;
  param: string;
  message: string;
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

export interface EqualityPushdown {
  /** Paystack query parameter name. */
  param: string;
  /**
   * Optional predicate applied to the rendered string value. When it returns
   * false the filter is not sent to Paystack and PostgreSQL evaluates the
   * original qual locally. Use this when the SQL column stores a different
   * identifier shape than the API parameter expects (for example, a
   * `subaccount_code` such as `ACCT_...` vs. a numeric subaccount ID).
   */
  accepts?: (value: string) => boolean;
}

export type EqualityPushdownSpec = string | EqualityPushdown;

export interface PushdownConfig {
  /** SQL column name -> Paystack equality filter. */
  equality?: Record<string, EqualityPushdownSpec>;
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
  requiredQuals?: RequiredQual[];
  requiredParams?: RequiredParam[];
  pathFor?: (ctx: ScanContextLike) => string;
  scanMethod?: "get" | "post";
  scanBody?: {
    fields: Record<string, string>;
    required?: string[];
  };
  pagination?: boolean;
  scanEnabled?: boolean;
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
