import { _decorator, input, Input, EventTouch } from 'cc';
import { BaseNodeCmpt } from '../../base/baseNodeCmpt';
import { EventName } from '../../definitions/eventName';
import { EventAlias } from '../../definitions/eventAlias';
import { App } from '../../core/app';
const { ccclass, property } = _decorator;
/**
 * 射线碰撞检测
 */
@ccclass('screenRayCmpt')
export class screenRayCmpt extends BaseNodeCmpt {
  // 是否处于可操作状态（一次触摸周期内）
  private active = false;
  private pointerId: number | null = null;
  private lastMoveX = -1;
  private lastMoveY = -1;

  onLoad() {
    super.onLoad();
  }

  start() {
    input.on(Input.EventType.TOUCH_START, this.onPointerBegin, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onPointerDrag, this);
    input.on(Input.EventType.TOUCH_END, this.onPointerEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onPointerEnd, this);
  }

  onDestroy() {
    input.off(Input.EventType.TOUCH_START, this.onPointerBegin, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onPointerDrag, this);
    input.off(Input.EventType.TOUCH_END, this.onPointerEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onPointerEnd, this);
  }

  private _emit(evt: EventTouch, which: 'start' | 'move' | 'end') {
    const p = evt.getUILocation();
    switch (which) {
      case 'start':
        // 对外使用新名，EventBridge 会归一到旧名
        App.event.emit(EventAlias.PointerBegin, p);
        break;
      case 'move':
        App.event.emit(EventAlias.PointerDrag, p);
        break;
      case 'end':
        App.event.emit(EventAlias.PointerEnd, p);
        break;
    }
  }

  onPointerBegin(event: EventTouch) {
    if (this.active) return; // 已在一次触摸周期
    this.active = true;
    this.pointerId = (event as any)?.getID ? (event as any).getID() : null;
    const p = event.getUILocation();
    this.lastMoveX = p.x;
    this.lastMoveY = p.y;
    this._emit(event, 'start');
  }

  onPointerDrag(event: EventTouch) {
    if (!this.active) {
      // 与原逻辑一致：首次 move 若未激活，则仅激活但不派发 move
      this.active = true;
      return;
    }
    const p = event.getUILocation();
    // 仅当位置发生变化时派发，避免相同坐标的冗余派发
    if (p.x !== this.lastMoveX || p.y !== this.lastMoveY) {
      this.lastMoveX = p.x;
      this.lastMoveY = p.y;
      this._emit(event, 'move');
    }
  }

  onPointerEnd(event: EventTouch) {
    this.active = false;
    this.pointerId = null;
    this.lastMoveX = -1;
    this.lastMoveY = -1;
    this._emit(event, 'end');
  }
}
