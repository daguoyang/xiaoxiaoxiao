import { EventBridge } from "./EventBridge";

export class EventHub extends EventBridge {
    public on(eventName: string, handler: (...args: any) => void, target: Object, priority: number = 0): number {
        this.subscribe(eventName, handler, target, priority);
        return 1;
    }

    public off(eventName: string, target: Object) {
        this.removeAll(target);
    }

    public offAll(target: Object) {
        this.removeAll(target);
    }

    /** 异步触发（别名） */
    public async emitAsync(eventName: string, ...args: any[]): Promise<void> {
        await this.broadcast(eventName, ...args);
    }

    /** 一次性订阅 */
    public once(eventName: string, handler: (...args: any) => void, target: Object, priority: number = 0): void {
        const dispose = this.subscribe(eventName, (...a: any[]) => {
            try { handler.apply(target, a); } finally { dispose(); }
        }, target, priority);
    }
}
