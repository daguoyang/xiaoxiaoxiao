import { Component, Node } from "cc";
import { SingletonClass } from "./InstanceManager";

interface Subscription {
    fn: Function;
    ctx: any;
    priority: number;
}

export class EventBridge extends SingletonClass<EventBridge> {
    private channels = new Map<string, Subscription[]>();
    // 事件别名映射（对外暴露新名，内部归一旧名）
    private alias: Record<string, string> = {
        // pointer 系
        'PointerBegin': 'TouchStart',
        'PointerDrag': 'TouchMove',
        'PointerEnd': 'TouchEnd',
        // 操作语义
        'GoOn': 'ContinueGame',
        'Replay': 'Restart',
        'ReturnLobby': 'BackHome',
    };

    private normalize(topic: string): string {
        return this.alias[topic] || topic;
    }

    protected onDestroy() {
        this.channels.clear();
    }

    subscribe(topic: string, fn: Function, ctx: any, priority: number = 0): () => void {
        topic = this.normalize(topic);
        if (this.isInvalid(ctx)) return () => {};

        const subs = this.channels.get(topic) || [];
        subs.push({ fn, ctx, priority });
        subs.sort((a, b) => b.priority - a.priority);
        this.channels.set(topic, subs);

        return () => this.remove(topic, fn);
    }

    async broadcast(topic: string, ...args: any[]): Promise<void> {
        topic = this.normalize(topic);
        const subs = this.channels.get(topic) || [];
        if (subs.length < 1) return;

        this.channels.set(topic, subs.filter(sub => {
            if (sub.ctx instanceof Component) {
                return !this.isInvalid(sub.ctx.node.parent);
            } else if (sub.ctx instanceof Node) {
                return !this.isInvalid(sub.ctx["parent"]);
            }
            return true;
        }));

        const validSubs = this.channels.get(topic) || [];
        for (const sub of validSubs) {
            if (this.isValid(sub.ctx)) {
                await sub.fn.apply(sub.ctx, args);
            }
        }
    }

    emit(topic: string, ...args: any[]): void {
        topic = this.normalize(topic);
        const subs = this.channels.get(topic) || [];
        if (subs.length < 1) return;

        this.channels.set(topic, subs.filter(sub => {
            if (sub.ctx instanceof Component) {
                return !this.isInvalid(sub.ctx.node.parent);
            } else if (sub.ctx instanceof Node) {
                return !this.isInvalid(sub.ctx["parent"]);
            }
            return true;
        }));

        this.channels.get(topic)?.forEach(sub => {
            sub.fn.apply(sub.ctx, args);
        });
    }

    remove(topic: string, fn: Function): void {
        const subs = this.channels.get(topic) || [];
        this.channels.set(topic, subs.filter(sub => sub.fn !== fn));
    }

    removeAll(ctx: any): void {
        if (this.isInvalid(ctx)) return;
        for (const [topic, subs] of this.channels) {
            this.channels.set(topic, subs.filter(sub => sub.ctx !== ctx));
        }
    }

    private isValid(ctx: any): boolean {
        return ctx && (!ctx.node || ctx.node.isValid);
    }

    private isInvalid(obj: any): boolean {
        return obj === undefined || obj === null;
    }
}
