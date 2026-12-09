import {COMMENT_LIMIT,commentBody} from '../engagementRules.mjs';

export function register(test,assert){
 test('comments preserve the text and trim only surrounding whitespace',()=>{
  assert.equal(commentBody('  Buena ruta! 🏃\nVamos  '),'Buena ruta! 🏃\nVamos');
  assert.throws(()=>commentBody('\n\t  '));
 });
 test('the comment length limit counts characters, including emoji',()=>{
  const text='🏃'.repeat(COMMENT_LIMIT);
  assert.equal(commentBody(text),text);
  assert.throws(()=>commentBody(text+'!'));
 });
}
