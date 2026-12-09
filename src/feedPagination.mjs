export const FEED_PAGE_SIZE=20;

export function sliceFeedPage(rows,limit=FEED_PAGE_SIZE){
 const items=rows.slice(0,limit);
 const last=rows.length>limit?items.at(-1):null;
 return {items,cursor:last?{id:last.id,published_at:last.published_at}:null};
}

export function mergeFeedItems(items,more){
 const unique=new Map(items.map(item=>[item.id,item]));
 for(const item of more)unique.set(item.id,item);
 return [...unique.values()];
}
