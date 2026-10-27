/**
 * Multi-touch safety for a 3D product editor.
 * A second finger MUST cancel a piece drag before the camera controls attempt
 * pinch/zoom. Pointer cancellation never writes a changed design.
 */
export type DownDecision="drag"|"camera"|"cancel-drag";
export type EndDecision="commit-drag"|"cancel-drag"|"other";
export class TouchGestureGate{
  private readonly pointers=new Set<number>();
  private dragId:number|null=null;
  down(pointerId:number,hitPlacedObject:boolean):DownDecision{
    if(!Number.isSafeInteger(pointerId))return "camera";
    this.pointers.add(pointerId);
    if(this.pointers.size>1){
      if(this.dragId!==null){this.dragId=null;return "cancel-drag";}
      return "camera";
    }
    if(hitPlacedObject){
      this.dragId=pointerId;
      return "drag";
    }
    return "camera";
  }
  canDrag(pointerId:number):boolean{
    return this.dragId===pointerId&&this.pointers.size===1;
  }
  end(pointerId:number,cancelled=false):EndDecision{
    const wasDrag=this.dragId===pointerId;
    this.pointers.delete(pointerId);
    if(wasDrag)this.dragId=null;
    if(wasDrag)return cancelled?"cancel-drag":"commit-drag";
    return "other";
  }
  reset():void{this.pointers.clear();this.dragId=null;}
  get draggingPointer():number|null{return this.dragId}
  get fingers():number{return this.pointers.size}
}
