import {sliceFeedPage,mergeFeedItems} from '../feedPagination.mjs';

export function register(test,assert){
 test('the feed cursor keeps the exact server timestamp and ID of the last shown item',()=>{
  const published_at='2026-03-01T10:00:00.00123+00:00';
  const posts=['c','b','a'].map(id=>({id,published_at,body:'data'}));
  const result=sliceFeedPage(posts,2);
  assert.deepEqual(result.items,posts.slice(0,2));
  assert.deepEqual(result.cursor,{id:'b',published_at});
  assert.equal(sliceFeedPage(posts,3).cursor,null);
  assert.equal(sliceFeedPage([],2).cursor,null);
 });
 test('appending a page preserves existing order and avoids duplicates',()=>{
  const items=[{id:'a',v:1},{id:'b',v:2}];
  assert.deepEqual(mergeFeedItems(items,[{id:'b',v:3},{id:'c',v:4}]),[{id:'a',v:1},{id:'b',v:3},{id:'c',v:4}]);
  assert.equal(items.length,2);
 });
}
