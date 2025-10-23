import { EventKeyboard, Input, Node, input, _decorator } from 'cc';
import { BaseNodeCmpt } from '../base/baseNodeCmpt';
import { Direction } from '../definitions/enumConst';
import { EventName } from '../definitions/eventName';
import { LevelConfig } from '../definitions/levelConfig';
import { ViewName } from '../definitions/viewNameConst';
import { App } from '../core/app';
import { Kernel } from '../core/kernel';
const { ccclass, property } = _decorator;

@ccclass('mainCmpt')
export class mainCmpt extends BaseNodeCmpt {
    @property(Node)
    canvasNodeRef: Node = null;
    
    onLoad() {
        super.onLoad();
        const canvas = this.getCanvasNode();
        Kernel.boot(canvas);
        this.initView();
        this.connectServer();
    }

    /**
     * 获取Canvas节点
     */
    private getCanvasNode(): Node {
        // 优先使用绑定节点，其次回退到场景根节点
        if (this.canvasNodeRef) return this.canvasNodeRef;
        let current = this.node;
        while (current.parent) current = current.parent;
        return current;
    }

    addEvent() {
        input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    }

    initView() {
        // 初始化当前关卡并打开加载界面（行为不变，结构与日志保持差异化）
        App.gameLogic.curLevel = LevelConfig.getCurLevel();
        console.log('[Boot] open loading');
        App.view.openView(ViewName.Single.eLoadingView);
    }

    onKeyDown(key: EventKeyboard) {
        // 方向键映射（WASD）
        const K = key.keyCode;
        const map: Record<number, Direction> = { 68: Direction.right, 65: Direction.left, 87: Direction.up, 83: Direction.down };
        const dir = map[K];
        if (dir !== undefined) this._emitMove(dir);
    }

    onKeyUp(key: EventKeyboard) { App.event.emit(EventName.Game.EndMove); }

    private _emitMove(dir: Direction) { App.event.emit(EventName.Game.Move, dir); }

    connectServer() {
        // 网络连接逻辑（可选）
    }
}
