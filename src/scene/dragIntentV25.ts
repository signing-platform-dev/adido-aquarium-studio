/** Distinguishes a deliberate decoration drag from an accidental tap/jitter.
 * All coordinates are CSS pixels. Keeps no personal or device information.
 * A second pointer is managed by TouchGestureGate and cancels this intent.
 */
export class DragIntentGate {
  private pointerId:number|null=null;
  private startX=0;
  private startY=0;
  private threshold=8;
  private moved=false;

  begin(pointerId:number,x:number,y:number,pointerType:string):void{
    this.cancel();
    if(!Number.isSafeInteger(pointerId)||![x,y].every(Number.isFinite))
      throw Error("Invalid pointer coordinates");
    this.pointerId=pointerId;
    this.startX=x;
    this.startY=y;
    this.threshold=pointerType==="touch"?10:pointerType==="pen"?5:4;
  }
  canMove(pointerId:number,x:number,y:number):boolean{
    if(pointerId!==this.pointerId||![x,y].every(Number.isFinite))return false;
    if(!this.moved)
      this.moved=Math.hypot(x-this.startX,y-this.startY)>=this.threshold;
    return this.moved;
  }
  end(pointerId:number):boolean{
    if(pointerId!==this.pointerId)return false;
    const moved=this.moved;
    this.cancel();
    return moved;
  }
  cancel():void{
    this.pointerId=null;
    this.moved=false;
  }
}
