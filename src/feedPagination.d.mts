export const FEED_PAGE_SIZE:20;
export type FeedCursor={id:string;published_at:string};
export function sliceFeedPage<T extends FeedCursor>(rows:T[],limit?:number):{items:T[];cursor:FeedCursor|null};
export function mergeFeedItems<T extends {id:string}>(items:T[],more:T[]):T[];
