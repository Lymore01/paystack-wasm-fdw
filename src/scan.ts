import type { Context, Row } from "supabase:wrappers/types@0.1.0";
import { guestError } from "./errors.js";
import { apiGet } from "./http.js";
import { buildCell } from "./mapping.js";
import {
  buildPushdownParams,
  extractSettlementId,
} from "./pushdown.js";
import {
  getResource,
  resourceNames,
  type ResourceDefinition,
} from "./resources/index.js";

const PER_PAGE = 50;
const PER_PAGE_STRING = String(PER_PAGE);

interface ScanState {
  definition: ResourceDefinition;
  settlementId?: string;
  baseParams: Record<string, string>;
  rows: Record<string, unknown>[];
  idx: number;
  page: number;
  pageCount: number;
  nextCursor?: string;
  lastPageSize: number;
  done: boolean;
}

let scanState: ScanState | undefined;

function normalizeData(data: unknown): Record<string, unknown>[] {
  if (Array.isArray(data)) {
    return data.filter(
      (item): item is Record<string, unknown> =>
        item !== null && typeof item === "object",
    );
  }
  if (data !== null && typeof data === "object") {
    return [data as Record<string, unknown>];
  }
  return [];
}

function positiveInt(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0;
  }
  return Math.floor(parsed);
}

function normalizeCursor(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const text = value.trim();
  if (text === "" || text === "null" || text === "undefined") {
    return undefined;
  }
  return text;
}

function fetchNextPage(): void {
  const state = scanState;
  if (!state || state.done) {
    return;
  }

  const usingCursor = state.nextCursor !== undefined;
  const params: Record<string, string> = {
    ...state.baseParams,
    perPage: PER_PAGE_STRING,
  };

  if (usingCursor) {
    params.next = state.nextCursor as string;
  } else {
    params.page = String(state.page);
  }

  const path = state.definition.pathFor
    ? state.definition.pathFor(state.settlementId)
    : state.definition.path;

  const payload = apiGet(path, params);
  const data = normalizeData(payload.data);

  state.rows = data;
  state.idx = 0;
  state.lastPageSize = data.length;

  if (data.length === 0) {
    state.done = true;
    state.nextCursor = undefined;
    return;
  }

  const meta = payload.meta ?? {};
  const pageCount = positiveInt(meta.pageCount);
  state.pageCount = pageCount;

  if (pageCount > 0) {
    // Offset pagination metadata is authoritative.
    state.nextCursor = undefined;
    if (state.page >= pageCount) {
      state.done = true;
    } else {
      state.page += 1;
    }
    return;
  }

  const nextCursor = normalizeCursor(meta.next);
  if (nextCursor !== undefined) {
    state.nextCursor = nextCursor;
    return;
  }

  state.nextCursor = undefined;
  if (usingCursor) {
    // Cursor endpoints signal the end of the dataset by omitting `next`.
    state.done = true;
  } else if (data.length < PER_PAGE) {
    state.done = true;
  } else {
    // No pagination metadata, but the page was full: probe the next page.
    state.page += 1;
  }
}

export function beginScan(ctx: Context): void {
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

  const quals = ctx.getQuals();

  let settlementId: string | undefined;
  if (definition.requiresSettlementId) {
    settlementId = extractSettlementId(quals);
    if (!settlementId) {
      throw guestError(
        `Querying '${definition.name}' requires a WHERE settlement_id = <id> predicate`,
      );
    }
  }

  const baseParams = buildPushdownParams(quals, definition.pushdown);

  scanState = {
    definition,
    settlementId,
    baseParams,
    rows: [],
    idx: 0,
    page: 1,
    pageCount: 0,
    nextCursor: undefined,
    lastPageSize: 0,
    done: false,
  };

  fetchNextPage();
}

export function iterScan(ctx: Context, row: Row): number | undefined {
  const state = scanState;
  if (!state) {
    throw guestError("iterScan called before beginScan");
  }

  if (state.idx >= state.rows.length) {
    if (!state.done) {
      fetchNextPage();
    }
    if (state.idx >= state.rows.length) {
      return undefined;
    }
  }

  const item = state.rows[state.idx];
  state.idx += 1;

  const context = { settlementId: state.settlementId };
  for (const column of ctx.getColumns()) {
    row.push(buildCell(item, column, context, state.definition));
  }

  return 0;
}

export function endScan(): void {
  scanState = undefined;
}
