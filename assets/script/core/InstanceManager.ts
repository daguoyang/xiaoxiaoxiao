/**
 * Lightweight singleton helper to preserve imports.
 * Behavior-compatible with previous InstanceManager usage.
 */
export class InstanceManager<T> {
  private static registry = new WeakMap<Function, any>();
  private initialized = false;

  get isReady(): boolean { return this.initialized; }

  public static acquire<U>(ctor: { new(): U }): U {
    if (!this.registry.has(ctor)) this.registry.set(ctor, new ctor());
    return this.registry.get(ctor) as U;
  }

  setup(...args: any[]) {
    this.onSetup(...args);
    this.initialized = true;
  }

  public teardown() {
    if (!this.initialized) return;
    this.onTeardown();
    this.initialized = false;
    const ctor = this.constructor as Function;
    if (InstanceManager.registry.has(ctor)) InstanceManager.registry.delete(ctor);
  }

  // Hooks for subclasses
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected onSetup(..._args: any[]) {}
  protected onTeardown() {}
}

// Temporary alias to keep legacy imports compiling
export { InstanceManager as SingletonClass };

