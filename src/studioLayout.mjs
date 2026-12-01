export const DEFAULT_FRAME=Object.freeze({frame_style:'stack',frame_primary:'back',frame_ratio:65,frame_corner:'bottom-right',frame_fit:'contain',frame_stats:true});
export function normalizeFrame(value){
 const v=value??{};
 return {frame_style:v.frame_style==='magazine'?'magazine':'stack',frame_primary:v.frame_primary==='front'?'front':'back',frame_ratio:[50,65,80].includes(v.frame_ratio)?v.frame_ratio:65,frame_corner:['top-left','top-right','bottom-left','bottom-right'].includes(v.frame_corner)?v.frame_corner:'bottom-right',frame_fit:v.frame_fit==='cover'?'cover':'contain',frame_stats:typeof v.frame_stats==='boolean'?v.frame_stats:true};
}
export function swapFrame(value){const f=normalizeFrame(value);return {...f,frame_primary:f.frame_primary==='back'?'front':'back'};}
