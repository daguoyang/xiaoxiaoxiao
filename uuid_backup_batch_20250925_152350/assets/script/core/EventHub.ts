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
}