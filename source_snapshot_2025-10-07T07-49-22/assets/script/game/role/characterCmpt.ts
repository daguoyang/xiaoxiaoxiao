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
        const speed = dt * 10;
        const pos = this.node.getPosition();
        const move = this._deltaByDir(this.dir, speed);
        pos.x += move.dx;
        pos.z += move.dz;
        this.node.setPosition(pos);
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

    onDestroy() {
        super.onDestroy()
        App.event.off(EventName.Game.Move, this);
        App.event.off(EventName.Game.EndMove, this);
    }
}


