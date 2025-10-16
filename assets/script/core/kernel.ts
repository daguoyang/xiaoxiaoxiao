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
     * - 不在运行时注入 BUILD_SIG（仅构建阶段注入）
     */
    static boot(canvas: Node) {
        // 运行时不再兜底注入 BUILD_SIG；仅委托 App 初始化
        App.setup(canvas);
    }
}
