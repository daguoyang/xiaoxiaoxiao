export class GameServices {
    private registry = new Map<symbol, any>();

    static tokens = {
        Events: Symbol('Events'),
        Views: Symbol('Views'),
        Audio: Symbol('Audio'),
        Engine: Symbol('Engine'),
        User: Symbol('User'),
        Platform: Symbol('Platform'),
        I18n: Symbol('I18n'),
        Notice: Symbol('Notice')
    };

    register<T>(token: symbol, instance: T): void {
        this.registry.set(token, instance);
    }

    get<T>(token: symbol): T {
        const instance = this.registry.get(token);
        if (!instance) {
            console.warn(`Service not found for token: ${token.toString()}`);
        }
        return instance as T;
    }

    has(token: symbol): boolean {
        return this.registry.has(token);
    }

    unregister(token: symbol): void {
        this.registry.delete(token);
    }

    clear(): void {
        this.registry.clear();
    }
}

export const Services = new GameServices();