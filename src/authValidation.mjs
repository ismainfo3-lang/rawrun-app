export function validEmail(value){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())&&value.trim().length<=254;}
export function normalizeUsername(value){return value.trim().toLowerCase();}
export function validateProfile(name,username,adult){
 if(name.trim().length<1||name.trim().length>60)return 'Escribe un nombre de entre 1 y 60 caracteres.';
 if(!/^[a-z0-9_]{3,24}$/.test(normalizeUsername(username)))return 'El usuario debe tener entre 3 y 24 letras minúsculas, números o guiones bajos.';
 if(!adult)return 'La beta está reservada a mayores de 18 años.';
 return null;
}
export function validateCredentials(email,password,signUp,adult){
 if(!validEmail(email))return 'Introduce un correo válido.';
 if(signUp&&(password.length<10||password.length>72))return 'Usa una contraseña de entre 10 y 72 caracteres.';
 if(!password)return 'Introduce tu contraseña.';
 if(signUp&&!adult)return 'La beta está reservada a mayores de 18 años.';
 return null;
}
