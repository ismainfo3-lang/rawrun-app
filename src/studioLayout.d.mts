export type FrameLayout={frame_style:'stack'|'magazine';frame_primary:'back'|'front';frame_ratio:50|65|80;frame_corner:'top-left'|'top-right'|'bottom-left'|'bottom-right';frame_fit:'contain'|'cover';frame_stats:boolean};
export const DEFAULT_FRAME:Readonly<FrameLayout>;
export function normalizeFrame(value?:unknown):FrameLayout;
export function swapFrame(value:FrameLayout):FrameLayout;
