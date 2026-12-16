declare module 'supabase:wrappers/types@0.1.0' {
  export type TypeOid = TypeOidBool | TypeOidI8 | TypeOidI16 | TypeOidF32 | TypeOidI32 | TypeOidF64 | TypeOidI64 | TypeOidNumeric | TypeOidString | TypeOidDate | TypeOidTimestamp | TypeOidTimestamptz | TypeOidJson;
  export interface TypeOidBool {
    tag: 'bool',
  }
  export interface TypeOidI8 {
    tag: 'i8',
  }
  export interface TypeOidI16 {
    tag: 'i16',
  }
  export interface TypeOidF32 {
    tag: 'f32',
  }
  export interface TypeOidI32 {
    tag: 'i32',
  }
  export interface TypeOidF64 {
    tag: 'f64',
  }
  export interface TypeOidI64 {
    tag: 'i64',
  }
  export interface TypeOidNumeric {
    tag: 'numeric',
  }
  export interface TypeOidString {
    tag: 'string',
  }
  export interface TypeOidDate {
    tag: 'date',
  }
  export interface TypeOidTimestamp {
    tag: 'timestamp',
  }
  export interface TypeOidTimestamptz {
    tag: 'timestamptz',
  }
  export interface TypeOidJson {
    tag: 'json',
  }
  export type Cell = CellBool | CellI8 | CellI16 | CellF32 | CellI32 | CellF64 | CellI64 | CellNumeric | CellString | CellDate | CellTimestamp | CellTimestamptz | CellJson;
  export interface CellBool {
    tag: 'bool',
    val: boolean,
  }
  export interface CellI8 {
    tag: 'i8',
    val: number,
  }
  export interface CellI16 {
    tag: 'i16',
    val: number,
  }
  export interface CellF32 {
    tag: 'f32',
    val: number,
  }
  export interface CellI32 {
    tag: 'i32',
    val: number,
  }
  export interface CellF64 {
    tag: 'f64',
    val: number,
  }
  export interface CellI64 {
    tag: 'i64',
    val: bigint,
  }
  export interface CellNumeric {
    tag: 'numeric',
    val: number,
  }
  export interface CellString {
    tag: 'string',
    val: string,
  }
  /**
   * seconds since Unix epoch
   */
  export interface CellDate {
    tag: 'date',
    val: bigint,
  }
  /**
   * microseconds since Unix epoch
   */
  export interface CellTimestamp {
    tag: 'timestamp',
    val: bigint,
  }
  export interface CellTimestamptz {
    tag: 'timestamptz',
    val: bigint,
  }
  export interface CellJson {
    tag: 'json',
    val: string,
  }
  export type Value = ValueCell | ValueArray;
  export interface ValueCell {
    tag: 'cell',
    val: Cell,
  }
  export interface ValueArray {
    tag: 'array',
    val: Array<Cell>,
  }
  export interface Param {
    id: number,
    typeOid: number,
  }
  export type OptionsType = OptionsTypeServer | OptionsTypeTable;
  export interface OptionsTypeServer {
    tag: 'server',
  }
  export interface OptionsTypeTable {
    tag: 'table',
  }
  export type FdwError = string;
  export type FdwResult = Result<void, FdwError>;
  export type Result<T, E> = { tag: 'ok', val: T } | { tag: 'err', val: E };
  
  export class Column implements Disposable {
    constructor(index: number)
    name(): string;
    num(): number;
    typeOid(): TypeOid;
    [Symbol.dispose](): void;
  }
  
  export class Context implements Disposable {
    constructor()
    getOptions(optionsType: OptionsType): Options;
    getQuals(): Array<Qual>;
    getColumns(): Array<Column>;
    getSorts(): Array<Sort>;
    getLimit(): Limit | undefined;
    [Symbol.dispose](): void;
  }
  
  export class Limit implements Disposable {
    constructor()
    count(): bigint;
    offset(): bigint;
    deparse(): string;
    [Symbol.dispose](): void;
  }
  
  export class Options implements Disposable {
    constructor(optionsType: OptionsType)
    get(key: string): string | undefined;
    /**
    * @throws {Error & { payload: FdwError }} The error of the result, as the `payload` of the thrown error.
    */
    require(key: string): string;
    requireOr(key: string, default_: string): string;
    [Symbol.dispose](): void;
  }
  
  export class Qual implements Disposable {
    constructor(index: number)
    field(): string;
    operator(): string;
    value(): Value;
    useOr(): boolean;
    param(): Param | undefined;
    deparse(): string;
    [Symbol.dispose](): void;
  }
  
  export class Row implements Disposable {
    constructor()
    cols(): Array<string>;
    cells(): Array<Cell | undefined>;
    push(cell: Cell | undefined): void;
    [Symbol.dispose](): void;
  }
  
  export class Sort implements Disposable {
    constructor(index: number)
    field(): string;
    fieldNo(): number;
    reversed(): boolean;
    nullsFirst(): boolean;
    collate(): string | undefined;
    deparse(): string;
    deparseWithCollate(): string;
    [Symbol.dispose](): void;
  }
}
