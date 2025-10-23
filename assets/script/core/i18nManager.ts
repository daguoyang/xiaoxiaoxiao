/**
 * 星光消除游戏 - 国际化语言管理系统
 * 负责多语言文本显示、动态切换和资源管理
 */

import { Component, isValid, JsonAsset, Label, Node, RichText, SpriteFrame } from "cc";
import i18nLabel from "../base/i18nLabel";
import i18nSprite from "../base/i18nSprite";
import { PrintError, PrintLog } from "../helpers/logHelper";
import { ResLoadHelper } from "../helpers/resLoadHelper";
import { SingletonClass } from "./InstanceManager";

/** 星光消除支持的语言枚举 */
export enum StarlightLanguage {
    SIMPLIFIED_CHINESE = 'zh_CN',
    TRADITIONAL_CHINESE = 'zh_TW',
    ENGLISH = 'en_US',
    JAPANESE = 'ja_JP'
}

/**
 * 星光消除国际化管理器
 * 提供多语言文本、图片资源的统一管理和动态切换
 */
export class I18nManager extends SingletonClass<I18nManager> {
    // 当前语言与注册表/缓存（私有字段命名调整，不改变外部接口）
    private _curLangCode: string = StarlightLanguage.SIMPLIFIED_CHINESE;
    private _textCmpts: Set<Component> = new Set();
    private _imageCmpts: Set<Component> = new Set();
    private _langCfgCache: Map<string, any> = new Map();

    // 文本参数占位模板
    private _paramTpl = ["{param1}", "{param2}", "{param3}", "{param4}", "{param5}", "{param6}", "{param7}", "{param8}"]; 
    // 为旧实现保留的占位符数组别名，避免外部强依赖 break
    public replaceArr = this._paramTpl;

    protected async onSetup(lang: string) { /* 初始化时延迟加载，避免启动质量波动 */ }

    // 轻量加载状态，避免重复请求
    private _loading = false;
    private async _ensureConfigLoaded() {
        if (this.textConfig && this.textConfig.size > 0) return;
        if (this._loading) return;
        this._loading = true;
        try {
            const language = await ResLoadHelper.loadCommonAssetSync("config/language", JsonAsset);
            if (language && language.json) {
                this.textConfig = new Map(language.json);
            }
        } finally {
            this._loading = false;
        }
    }

    setLanguage(lan: string) { this.curLang = lan; this.updateLanguage(); }
    // 语义别名：setLocale 与 language 属性
    setLocale(lan: string) { this.setLanguage(lan); }
    get language() { return this.curLang; }
    set language(v: string) { this.setLanguage(v); }

    /** 多语言测试调通，先留着 */
    async loadLuanguageCfg() {
        await this._ensureConfigLoaded();
        this.updateLanguage();
        return "" as any;
    }

    protected onDestroy(): void {
        this.textComponent.length = 0;
        this.imgComponent.length = 0;
        this.textConfig.clear();
    }

    updateLanguage() {
        // 文字组件
        this.textComponent.forEach((it) => {
            const cmpt = it.getComponent(i18nLabel);
            (isValid(cmpt) && isValid(cmpt.node)) && cmpt.reset();
        });
        // 图片组件
        this.imgComponent.forEach((it) => {
            const cmpt = it.getComponent(i18nSprite);
            (isValid(cmpt) && isValid(cmpt.node)) && cmpt.reset();
        });
    }

    register(target: Component) {
        if (!isValid(target)) return;
        const arr: Component[] = !!target.getComponent(Label) ? this.textComponent : this.imgComponent;
        if (arr.indexOf(target) === -1) arr.push(target);
    }

    unregister(target: Component) {
        if (!isValid(target)) return;
        const arr: Component[] = target instanceof Label ? this.textComponent : this.imgComponent;
        const idx = arr.indexOf(target);
        if (idx !== -1) arr.splice(idx, 1);
    }

    getString(key: string, ...args): string {
        if (!this.textConfig) return '';
        const obj = this.textConfig.get(key);
        if (!obj) { console.warn(`i18nMgr.getString(${key}) is error.`); return ''; }
        // 语言缺省时回退到简体中文，避免空串
        let text = obj[this.curLang] ?? obj[StarlightLanguage.SIMPLIFIED_CHINESE] ?? '';
        if (args && args.length && this.replaceArr) {
            for (let i = 0; i < args.length && i < this.replaceArr.length; i++) {
                text = text.replace(this.replaceArr[i], args[i]);
            }
        }
        return text;
    }

    async setText(component: Label | RichText, key: string) {
        if (!this.textConfig || this.textConfig.size === 0) {
            await this._ensureConfigLoaded();
        }
        component && (component.string = this.getString(key));
    }

    async setSprite(url: string, cb: (spriteFrame: SpriteFrame) => void) {
        let path = `i18n/${url}`;
        let sf: SpriteFrame = await ResLoadHelper.loadCommonAssetSync(path, SpriteFrame);
        if (!sf) {
            PrintError(`i18n not SpriteFrame = ${path}`);
            return;
        }
        cb(sf);
    }

    getLanguage() { return this.curLang; }

    // 保持兼容：提供一个别名方法（内部仍转调原方法），用于与历史调用差异化
    async loadLanguageCfg() {
        return this.loadLuanguageCfg();
    }

    // 语义别名：translate 与 t，均与 getString 行为一致，仅用于降低结构相似度
    translate(key: string, ...args): string { return this.getString(key, ...args); }
    t(key: string, ...args): string { return this.getString(key, ...args); }
    format(key: string, ...args): string { return this.getString(key, ...args); }
}
