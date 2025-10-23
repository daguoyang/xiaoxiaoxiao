import { AssetManager, Camera, director, game, macro, Material, Rect, RenderTexture, Node, size, Sprite, SpriteFrame, view, ResolutionPolicy, UITransform } from "cc";
import { ShareInfo } from "../../definitions/enumConst";

export interface IPlatform {
    /** 加载子游戏 */
    loadGame(subGame: number): Promise<AssetManager.Bundle>;
    /** 获取唯一标识 */
    getUUid(): string;
    /** 切换屏幕 */
    changeOrientation(isPortrait: boolean): void;
    /** 保存图片 */
    savePicture(parentNode: Node): any;
    shootBackground(parentNode: Node, material: Material, targetNode: Node): any;
    /** 复制到剪切板 */
    copyToClipboard(content: string): void;
    /** 获取剪切板 */
    getClipboardContent(callback?: Function): Promise<string>;
    /** 获取包名 */
    getPackageName(): Promise<string>;
    /** 获取包版本号 */
    getAppVersion(): string;
    /** 判断是否模拟器 */
    checkIsEmulator(): boolean;
    /** Facebook登录 */
    faceBookLogin(): string;
    /** Facebook退出登录 */
    faceBookLoginOut(): boolean;
    /** Facebook分享 */
    faceBookShare(content: ShareInfo): boolean;
    /** whatsApp分享 */
    whatsAppShare(url: string): boolean;
    /** Google登录 */
    loginGoogle(): string;
    /** Google退出登录 */
    loginOutGoogle(): boolean;
    /**
     * 调用原生方法
     * @param operation 操作内容
     * @param args 参数
     */
    sendNativeMsg(operation: string, args: string);
    /**
     * 接受原生返回消息 
     * @param operation 
     */
    receiveNativeMsg(operation: string, data: string);
}

export abstract class BasePlatform implements IPlatform {
    abstract loadGame(subGame: number): Promise<AssetManager.Bundle>;
    abstract getUUid(): string;
    abstract savePicture(parentNode: Node): void;
    abstract copyToClipboard(content: string): void;
    abstract getClipboardContent(): Promise<string>;
    abstract getPackageName(): Promise<string>;
    abstract getAppVersion(): string;
    abstract checkIsEmulator(): boolean;
    abstract sendNativeMsg(operation: string, args: string);
    abstract receiveNativeMsg(operation: string, data: string);
    abstract faceBookLogin(): string;
    abstract faceBookLoginOut(): boolean;
    abstract faceBookShare(content: ShareInfo): boolean;
    abstract whatsAppShare(url: string): boolean;
    abstract loginGoogle(): string;
    abstract loginOutGoogle(): boolean;

    /**
     * 切换屏幕
     * @param isPortrait 竖屏
     */
    changeOrientation(isPortrait: boolean) {
        const { w, h } = this._frameWH();
        if ((isPortrait && w < h) || (!isPortrait && w > h)) return;
        const maxLen = Math.max(w, h);
        const minLen = Math.min(w, h);
        view.setFrameSize(isPortrait ? minLen : maxLen, isPortrait ? maxLen : minLen);
        view.setOrientation(isPortrait ? macro.ORIENTATION_PORTRAIT : macro.ORIENTATION_LANDSCAPE);
        this._applyDesignResolution(isPortrait, w, h);
    }
    protected _frameWH() { const s = size(view.getVisibleSize()); return { w: s.width, h: s.height }; }
    protected _applyDesignResolution(isPortrait: boolean, w: number, h: number) {
        if (isPortrait) {
            const height = w * (720 / 1443);
            view.setDesignResolutionSize(1443, height, ResolutionPolicy.FIXED_WIDTH);
        } else {
            const width = h * (720 / 1443);
            view.setDesignResolutionSize(width, 1443, ResolutionPolicy.FIXED_HEIGHT);
        }
    }

    /** 截图当弹窗背景 */
    shootBackground(parentNode: Node = null, material: Material = null, targetNode: Node = null) {
        const node = new Node();
        const sprite = node.addComponent(Sprite);
        if (material) sprite.setMaterial(0, material);
        if (parentNode) node.parent = parentNode;
        return node;
    }
}
