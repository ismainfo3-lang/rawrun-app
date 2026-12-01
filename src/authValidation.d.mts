export function validEmail(value:string):boolean;
export function normalizeUsername(value:string):string;
export function validateProfile(name:string,username:string,adult:boolean):string|null;
export function validateCredentials(email:string,password:string,signUp:boolean,adult:boolean):string|null;
