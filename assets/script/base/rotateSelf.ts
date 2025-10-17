import { _decorator, Component } from 'cc';
const { ccclass } = _decorator;

@ccclass('rotateSelf')
export class SelfRotatingComponent extends Component {
    start() {}

    update(deltaTime: number) {
        this.node.angle -= 1.5;
    }
}

export { SelfRotatingComponent as rotateSelf };


