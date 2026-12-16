/// <reference path="./supabase-wrappers-types.d.ts" />
declare module 'supabase:wrappers/utils@0.1.0' {
  export function reportInfo(msg: string): void;
  export function reportNotice(msg: string): void;
  export function reportWarning(msg: string): void;
  export function reportError(msg: string): void;
  export function cellToString(cell: Cell | undefined): string;
  export function getVaultSecret(secretId: string): string | undefined;
  export type Cell = import('supabase:wrappers/types@0.1.0').Cell;
}
