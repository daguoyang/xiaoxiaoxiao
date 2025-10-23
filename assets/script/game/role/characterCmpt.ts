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
        this._tickMove(dt);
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

    private _tickMove(dt: number) {
        // 将速度采样与方向解耦，便于后续加入加速/阻尼，不改变现有速度语义
        const step = this._sampleSpeed(dt);
        const delta = this._deltaByDir(this.dir, step);
        const pos = this.node.getPosition();
        this.node.setPosition(pos.x + delta.dx, pos.y, pos.z + delta.dz);
    }

    private _sampleSpeed(dt: number) {
        // 速度采样：保留等价的 dt*speedFactor 语义
        return dt * this.speedFactor;
    }

    onDestroy() {
        super.onDestroy()
        App.event.off(EventName.Game.Move, this);
        App.event.off(EventName.Game.EndMove, this);
    }
}


