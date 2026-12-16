declare module 'supabase:wrappers/jwt@0.1.0' {
  /**
   * @throws {Error & { payload: JwtError }} The error of the result, as the `payload` of the thrown error.
   */
  export function encode(payload: Array<[string, string]>, algo: string, key: string, ttlHours: number): string;
  export type JwtError = string;
  export type JwtResult = Result<string, JwtError>;
  export type Result<T, E> = { tag: 'ok', val: T } | { tag: 'err', val: E };
}
