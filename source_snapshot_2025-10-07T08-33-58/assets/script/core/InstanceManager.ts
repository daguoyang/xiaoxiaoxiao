/**
 * 实例管理器基类，用于单例模式实现
 */
export class InstanceManager<T> {
    private static registry = new WeakMap<Function, any>();
    private initialized: boolean = false;

    get isReady(): boolean {
        return this.initialized;
    }

    public static acquire<T>(constructor: { new(): T }): T {
        if (!this.registry.has(constructor)) {
            this.registry.set(constructor, new constructor());
        }
        return this.registry.get(constructor) as T;
    }

    setup(...args: any[]) {
        this.onSetup(...args);
        this.initialized = true;
    }

    public teardown() {
        if (!this.initialized) return;
        this.onTeardown();
        this.initialized = false;

        const constructor = this.constructor as Function;
        if (InstanceManager.registry.has(constructor)) {
            InstanceManager.registry.delete(constructor);
        }
    }

    protected onSetup(...args: any[]) {
        // 子类实现
    }

    protected onTeardown() {
        // 子类实现
    }
}

// 临时兼容性导出，方便逐步迁移
export { InstanceManager as SingletonClass };