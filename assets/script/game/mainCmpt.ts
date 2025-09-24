import { EventKeyboard, Input, Node, input, _decorator } from 'cc';
import { BaseNodeCmpt } from '../base/baseNodeCmpt';
import { Direction } from '../definitions/enumConst';
import { EventName } from '../definitions/eventName';
import { LevelConfig } from '../definitions/levelConfig';
import { ViewName } from '../definitions/viewNameConst';
import { App } from '../core/app';
const { ccclass, property } = _decorator;

@ccclass('mainCmpt')
export class mainCmpt extends BaseNodeCmpt {
    @property(Node)
    canvase: Node = null;
    
    onLoad() {
        super.onLoad();

        // 确保Canvas节点正确
        const canvas = this.getCanvasNode();
        console.log(`🎯 使用Canvas节点: ${canvas?.name}`);

        App.setup(canvas);
        this.initView();
        this.connectServer();
    }

    /**
     * 获取Canvas节点
     */
    private getCanvasNode(): Node {
        // 方法1：使用绑定的节点
        if (this.canvase) {
            console.log(`✅ 使用绑定的节点: ${this.canvase.name}`);
            return this.canvase;
        }

        // 方法2：查找Canvas节点
        let current = this.node;
        while (current.parent) {
            current = current.parent;
        }
        console.log(`✅ 使用根节点: ${current.name}`);
        return current;
    }

    addEvent() {
        input.on(Input.EventType.KEY_DOWN, this.evtKeyDown, this);
        input.on(Input.EventType.KEY_UP, this.evtKeyUp, this);
    }

    initView() {
        App.gameLogic.curLevel = LevelConfig.getCurLevel();
        App.view.openView(ViewName.Single.eLoadingView);
    }

    evtKeyDown(key: EventKeyboard) {
        key.keyCode == 68 && App.event.emit(EventName.Game.Move, Direction.right);
        key.keyCode == 65 && App.event.emit(EventName.Game.Move, Direction.left);
        key.keyCode == 87 && App.event.emit(EventName.Game.Move, Direction.up);
        key.keyCode == 83 && App.event.emit(EventName.Game.Move, Direction.down);
    }

    evtKeyUp(key: EventKeyboard) {
        App.event.emit(EventName.Game.EndMove);
    }

    connectServer() {
        // 网络连接逻辑（可选）
    }
}
