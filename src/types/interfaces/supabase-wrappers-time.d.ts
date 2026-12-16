declare module 'supabase:wrappers/time@0.1.0' {
  /**
   * get seconds since Unix epoch
   */
  export function epochSecs(): bigint;
  /**
   * parse RFC3339 string to microseconds since Unix epoch
   *
   * @throws {Error & { payload: TimeError }} The error of the result, as the `payload` of the thrown error.
   */
  export function parseFromRfc3339(s: string): bigint;
  /**
   * parse string from an user-specified format to microseconds since Unix epoch
   *
   * @throws {Error & { payload: TimeError }} The error of the result, as the `payload` of the thrown error.
   */
  export function parseFromStr(s: string, fmt: string): bigint;
  /**
   * convert microseconds since Unix epoch to RFC3339 string
   *
   * @throws {Error & { payload: TimeError }} The error of the result, as the `payload` of the thrown error.
   */
  export function epochMsToRfc3339(msecs: bigint): string;
  /**
   * sleep for a while
   */
  export function sleep(millis: bigint): void;
  export type TimeError = string;
  export type TimeResult = Result<bigint, TimeError>;
  export type Result<T, E> = { tag: 'ok', val: T } | { tag: 'err', val: E };
}
