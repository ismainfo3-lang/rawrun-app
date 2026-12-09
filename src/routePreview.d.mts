import type {RoutePoint} from './run.mjs';
export type PreviewPoint={x:number;y:number};
export function projectRoute(route:readonly RoutePoint[]|undefined,width:number,height:number):PreviewPoint[][];
