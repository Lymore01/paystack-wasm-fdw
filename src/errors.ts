/**
 * Errors raised inside the Wasm guest.
 *
 * The Wrappers host surfaces guest failures with a `host: 'guest'` prefix in
 * many deployments, but we include it explicitly so logs are unambiguous even
 * when the error is wrapped by an older host version.
 */
export function guestError(message: string): Error {
  return new Error(`host: 'guest': ${message}`);
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return String(error);
  }
}

export function truncate(value: string, max = 500): string {
  if (value.length <= max) {
    return value;
  }
  return `${value.slice(0, max)}…`;
}
