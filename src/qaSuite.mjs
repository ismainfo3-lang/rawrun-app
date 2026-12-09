import {register as activity} from './qaCases/activity.mjs';
import {register as authValidation} from './qaCases/authValidation.mjs';
import {register as backupPayload} from './qaCases/backupPayload.mjs';
import {register as devSimulation} from './qaCases/devSimulation.mjs';
import {register as friendRules} from './qaCases/friendRules.mjs';
import {register as moment} from './qaCases/moment.mjs';
import {register as rawStudio} from './qaCases/rawStudio.mjs';
import {register as route} from './qaCases/route.mjs';
import {register as run} from './qaCases/run.mjs';
import {register as socialPayload} from './qaCases/socialPayload.mjs';
export const suiteNames=Object.freeze(["activity","authValidation","backupPayload","devSimulation","friendRules","moment","rawStudio","route","run","socialPayload"]);
const suites=[activity,authValidation,backupPayload,devSimulation,friendRules,moment,rawStudio,route,run,socialPayload];
function same(a,b){
 if(Object.is(a,b))return true;
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return false;
 if(Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))return false;
 const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();
 return ak.length===bk.length&&ak.every((key,i)=>key===bk[i]&&same(a[key],b[key]));
}
const printable=v=>{try{return JSON.stringify(v)??String(v);}catch{return String(v);}};
const assert={
 equal(a,b){if(!Object.is(a,b))throw Error('Expected '+printable(b)+', received '+printable(a));},
 deepEqual(a,b){if(!same(a,b))throw Error('Expected '+printable(b)+', received '+printable(a));},
 ok(a){if(!a)throw Error('Expected truthy value');},
 throws(fn){let caught=false;try{fn();}catch{caught=true;}if(!caught)throw Error('Expected rejection');}
};
export function runQaSuite(){
 const results=[];
 suites.forEach((register,i)=>{
  const group=suiteNames[i];
  try{
   register((name,fn)=>{
    try{
     const value=fn();
     if(value&&typeof value.then==='function')throw Error('Async test not supported in isolated device suite');
     results.push({group,name,passed:true});
    }catch(e){results.push({group,name,passed:false,error:e instanceof Error?e.message:String(e)});}
   },assert);
  }catch(e){results.push({group,name:'Register suite',passed:false,error:e instanceof Error?e.message:String(e)});}
 });
 return results;
}
