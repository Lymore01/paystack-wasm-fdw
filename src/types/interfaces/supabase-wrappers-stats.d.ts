declare module 'supabase:wrappers/stats@0.1.0' {
  export function incStats(fdwName: string, metric: Metric, inc: bigint): void;
  export function getMetadata(fdwName: string): Metadata;
  export function setMetadata(fdwName: string, metadata: Metadata): void;
  export type Metadata = string | undefined;
  export type Metric = MetricCreateTimes | MetricRowsIn | MetricRowsOut | MetricBytesIn | MetricBytesOut;
  export interface MetricCreateTimes {
    tag: 'create-times',
  }
  export interface MetricRowsIn {
    tag: 'rows-in',
  }
  export interface MetricRowsOut {
    tag: 'rows-out',
  }
  export interface MetricBytesIn {
    tag: 'bytes-in',
  }
  export interface MetricBytesOut {
    tag: 'bytes-out',
  }
}
