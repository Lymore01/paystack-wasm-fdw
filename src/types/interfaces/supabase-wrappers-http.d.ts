declare module 'supabase:wrappers/http@0.1.0' {
  /**
   * @throws {Error & { payload: HttpError }} The error of the result, as the `payload` of the thrown error.
   */
  export function get(req: Request): Response;
  /**
   * @throws {Error & { payload: HttpError }} The error of the result, as the `payload` of the thrown error.
   */
  export function post(req: Request): Response;
  /**
   * @throws {Error & { payload: HttpError }} The error of the result, as the `payload` of the thrown error.
   */
  export function put(req: Request): Response;
  /**
   * @throws {Error & { payload: HttpError }} The error of the result, as the `payload` of the thrown error.
   */
  export function patch(req: Request): Response;
  export { _delete as delete };
  /**
   * @throws {Error & { payload: HttpError }} The error of the result, as the `payload` of the thrown error.
   */
  function _delete(req: Request): Response;
  /**
   * @throws {Error & { payload: HttpError }} The error of the result, as the `payload` of the thrown error.
   */
  export function errorForStatus(resp: Response): void;
  export type Headers = Array<[string, string]>;
  export type Method = MethodGet | MethodPost | MethodPut | MethodPatch | MethodDelete;
  export interface MethodGet {
    tag: 'get',
  }
  export interface MethodPost {
    tag: 'post',
  }
  export interface MethodPut {
    tag: 'put',
  }
  export interface MethodPatch {
    tag: 'patch',
  }
  export interface MethodDelete {
    tag: 'delete',
  }
  export interface Request {
    method: Method,
    url: string,
    headers: Headers,
    body: string,
  }
  export interface Response {
    url: string,
    statusCode: number,
    headers: Headers,
    body: string,
  }
  export type HttpError = string;
  export type HttpResult = Result<Response, HttpError>;
  export type Result<T, E> = { tag: 'ok', val: T } | { tag: 'err', val: E };
}
