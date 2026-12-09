export type QaResult={group:string;name:string;passed:boolean;error?:string};
export const suiteNames:readonly string[];
export function runQaSuite():QaResult[];
