import { _decorator } from 'cc';
import { BaseNodeCmpt } from '../../base/baseNodeCmpt';
import { Direction } from '../../definitions/enumConst';
import { EventName } from '../../definitions/eventName';
import { App } from '../../core/app';
const { ccclass, property } = _decorator;

@ccclass('roleCmpt')
export class roleCmpt extends BaseNodeCmpt {
    private moving = false;
    private dir: Direction = Direction.left;
    private readonly speedFactor = 10; // 与原有 dt*10 行为一致

    onLoad() {
        super.onLoad();
    }

    addEvent() {
        App.event.on(EventName.Game.Move, this.evtMove, this);
        App.event.on(EventName.Game.EndMove, this.evtEndMove, this);
    }

    evtMove(direction: Direction) {
        this.dir = direction;
        this.moving = true;
    }

    evtEndMove() {
        this.moving = false;
    }

    update(dt: number) {
        if (!this.moving) return;
        this._applyMovement(dt);
    }

    private _deltaByDir(dir: Direction, s: number) {
        // 采用查表方式替代 switch，提高可读性并降低相似结构
        const table: Record<number, { dx: number; dz: number }> = {
            [Direction.left]: { dx: +s, dz: 0 },
            [Direction.right]: { dx: -s, dz: 0 },
            [Direction.up]: { dx: 0, dz: +s },
            [Direction.down]: { dx: 0, dz: -s },
        };
        return table[dir] || { dx: 0, dz: 0 };
    }

    private _applyMovement(dt: number) {
        const step = dt * this.speedFactor;
        const { dx, dz } = this._deltaByDir(this.dir, step);
        const pos = this.node.getPosition();
        pos.x += dx;
        pos.z += dz;
        this.node.setPosition(pos);
    }

    onDestroy() {
        super.onDestroy()
        App.event.off(EventName.Game.Move, this);
        App.event.off(EventName.Game.EndMove, this);
    }
}


