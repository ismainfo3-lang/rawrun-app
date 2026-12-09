export const COMMENT_LIMIT = 500;

export function commentBody(value){
 const body=value.trim();
 if(!body||[...body].length>COMMENT_LIMIT)throw Error('Escribe un comentario de entre 1 y '+COMMENT_LIMIT+' caracteres.');
 return body;
}
