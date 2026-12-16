/// <reference path="./supabase-wrappers-types.d.ts" />
declare module 'supabase:wrappers/routines@0.1.0' {
  /**
   * ----------------------------------------------
   * foreign data wrapper interface functions
   * ----------------------------------------------
   * define host version requirement, e.g, "^1.2.3"
   */
  export function hostVersionRequirement(): string;
  /**
   * fdw initialization
   */
  export function init(ctx: Context): FdwResult;
  /**
   * data scan
   */
  export function beginScan(ctx: Context): FdwResult;
  /**
   * @throws {FdwError} To return the error of the result, throw it, or an `Error` that has it as its `payload`.
   */
  export function iterScan(ctx: Context, row: Row): number | undefined;
  export function reScan(ctx: Context): FdwResult;
  export function endScan(ctx: Context): FdwResult;
  /**
   * data modify
   */
  export function beginModify(ctx: Context): FdwResult;
  export function insert(ctx: Context, row: Row): FdwResult;
  export function update(ctx: Context, rowid: Cell, newRow: Row): FdwResult;
  export { _delete as delete };
  function _delete(ctx: Context, rowid: Cell): FdwResult;
  export function endModify(ctx: Context): FdwResult;
  export type Cell = import('supabase:wrappers/types@0.1.0').Cell;
  export type Row = import('supabase:wrappers/types@0.1.0').Row;
  export type Context = import('supabase:wrappers/types@0.1.0').Context;
  export type FdwError = import('supabase:wrappers/types@0.1.0').FdwError;
  export type FdwResult = import('supabase:wrappers/types@0.1.0').FdwResult;
}
