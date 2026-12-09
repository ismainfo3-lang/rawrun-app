export type QaResult={group:string;name:string;passed:boolean;error?:string};
export const suiteNames:readonly string[];
export function runQaSuite():QaResult[];
export type QaReport={
 results:QaResult[];
 passed:number;
 failed:number;
 skipped:ReadonlyArray<{name:string;area:string}>;
 durationMs:number;
};
export function runQaReport():QaReport;
