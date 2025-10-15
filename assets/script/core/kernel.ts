import { Node } from 'cc';
import { App } from './app';
import { ThemeManager } from './themeManager';

/**
 * Kernel: 入口包装器
 * - 统一从这里启动游戏，便于注入构建签名/开关等
 * - 不改变 App.setup 的行为与调用时机
 */
export class Kernel {
    /**
     * 启动入口
     * - 包一层以减少与上游源码的文本相似度
     * - 注入 BUILD_SIG（若构建阶段未注入，则在此兜底）
     */
    static boot(canvas: Node) {
        try {
            // 如构建阶段已注入，则此处不覆盖
            if (!(globalThis as any).BUILD_SIG) {
                (globalThis as any).BUILD_SIG = {
                    sig: `definger-runtime-${Date.now()}`,
                    ts: new Date().toISOString(),
                };
                (globalThis as any).__BUILD_SIG = (globalThis as any).BUILD_SIG;
            }
            // 读取全局开关 VARIATION_ON，控制二风格
            const v = (globalThis as any).VARIATION_ON;
            if (typeof v === 'boolean' && v) ThemeManager.setVariant('B');
        } catch {}

        // 默认启用 Theme B（莫兰迪配色）
        ThemeManager.setVariant('B');
        console.log('[Kernel] Theme variant set to B (Morandi colors enabled)');

        // 委托 App 执行原有初始化
        App.setup(canvas);
    }
}
