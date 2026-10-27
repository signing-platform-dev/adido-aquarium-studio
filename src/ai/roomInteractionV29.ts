import type {RoomRect} from "./placement";
/** UI-only pixel-overlay movements. These are not metric room measurements. */
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function boundedOverlay(rect:RoomRect):RoomRect{
 if(![rect.x,rect.y,rect.width,rect.height].every(Number.isFinite)||
    rect.width<=0||rect.height<=0)throw Error("Invalid room overlay");
 const width=clamp(rect.width,.18,.70);
 const height=clamp(rect.height,.12,.59);
 return {x:clamp(rect.x,0,1-width),y:clamp(rect.y,0,1-height),width,height};
}
export function moveOverlay(rect:RoomRect,dx:number,dy:number):RoomRect{
 if(!Number.isFinite(dx)||!Number.isFinite(dy))throw Error("Invalid overlay movement");
 return boundedOverlay({...rect,x:rect.x+dx,y:rect.y+dy});
}
export function resizeOverlay(rect:RoomRect,newWidth:number,tankAspect:number):RoomRect{
 if(!Number.isFinite(newWidth)||!Number.isFinite(tankAspect)||tankAspect<=0)
   throw Error("Invalid room overlay scale");
 const original=boundedOverlay(rect);
 const width=clamp(newWidth,.18,.70);
 const height=clamp(width/tankAspect*1.2,.12,.59);
 return boundedOverlay({
  x:original.x+original.width/2-width/2,
  y:original.y+original.height/2-height/2,
  width,height
 });
}
export function arrowOverlay(rect:RoomRect,key:string,shift=false):RoomRect|null{
 const step=shift?.05:.015;
 switch(key){
   case "ArrowLeft": return moveOverlay(rect,-step,0);
   case "ArrowRight":return moveOverlay(rect,step,0);
   case "ArrowUp":return moveOverlay(rect,0,-step);
   case "ArrowDown":return moveOverlay(rect,0,step);
   default:return null;
 }
}
