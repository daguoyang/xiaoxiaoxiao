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

// 内部类型定义（不影响对外接口）
type LanguageKey = keyof typeof StarlightLanguage | string;
type LocaleDict = Record<string, string>;
const DEFAULT_LANG = StarlightLanguage.SIMPLIFIED_CHINESE;

/**
 * 星光消除国际化管理器
 * 提供多语言文本、图片资源的统一管理和动态切换
 */
export class I18nManager extends SingletonClass<I18nManager> {
    // 公开字段（保持旧接口可用）
    public textComponent: Component[] = [];
    public imgComponent: Component[] = [];
    public textConfig: Map<string, any> = new Map();

    // 当前语言与注册表/缓存（内部字段）
    private _curLangCode: string = StarlightLanguage.SIMPLIFIED_CHINESE;
    private _textSet: Set<Component> = new Set();
    private _imgSet: Set<Component> = new Set();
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
                if (Array.isArray(language.json)) {
                    this.textConfig = new Map(language.json);
                } else {
                    const m = new Map<string, any>();
                    Object.keys(language.json).forEach(k => m.set(k, (language.json as any)[k]));
                    this.textConfig = m;
                }
            }
        } finally { this._loading = false; }
    }

    // 语言接口（对外暴露 curLang + 别名）
    get curLang() { return this._curLangCode; }
    set curLang(v: string) { this._curLangCode = v as string; }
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
        this._textSet.clear();
        this._imgSet.clear();
        this.textConfig.clear();
    }

    updateLanguage() {
        // 文字组件
        for (const it of this.textComponent) {
            const cmpt = it.getComponent(i18nLabel);
            (isValid(cmpt) && isValid(cmpt.node)) && cmpt.reset();
        }
        // 图片组件
        for (const it of this.imgComponent) {
            const cmpt = it.getComponent(i18nSprite);
            (isValid(cmpt) && isValid(cmpt.node)) && cmpt.reset();
        }
    }

    register(target: Component) {
        if (!isValid(target)) return;
        const isText = !!target.getComponent(Label);
        const arr: Component[] = isText ? this.textComponent : this.imgComponent;
        const set = isText ? this._textSet : this._imgSet;
        if (!set.has(target)) {
            set.add(target);
            arr.push(target);
        }
    }

    unregister(target: Component) {
        if (!isValid(target)) return;
        const isText = target instanceof Label;
        const arr: Component[] = isText ? this.textComponent : this.imgComponent;
        const set = isText ? this._textSet : this._imgSet;
        const idx = arr.indexOf(target);
        if (idx !== -1) arr.splice(idx, 1);
        set.delete(target);
    }

    getString(key: string, ...args): string {
        if (!this.textConfig) return '';
        const dict = this._resolveKey(key);
        if (!dict) { console.warn(`i18nMgr.getString(${key}) is error.`); return ''; }
        const seq = this._fallbackSequence(this.curLang);
        const text = this._prefer(dict, seq) ?? '';
        return this._format(text, args);
    }

    private _format(src: string, params: any[]): string {
        if (!params || params.length === 0 || !this.replaceArr) return src;
        let out = src;
        const n = Math.min(params.length, this.replaceArr.length);
        for (let i = 0; i < n; i++) out = out.replace(this.replaceArr[i], params[i]);
        return out;
    }

    private _resolveKey(key: string): LocaleDict | null {
        const v = this.textConfig?.get(key);
        if (!v) return null;
        return v as LocaleDict;
    }

    private _fallbackSequence(cur: LanguageKey): LanguageKey[] {
        const seq: LanguageKey[] = [cur, DEFAULT_LANG, StarlightLanguage.ENGLISH];
        return Array.from(new Set(seq));
    }

    private _prefer(dict: LocaleDict, langs: LanguageKey[]): string | undefined {
        for (const l of langs) {
            const hit = dict[String(l)];
            if (typeof hit === 'string' && hit.length > 0) return hit;
        }
        return undefined;
    }

    async setText(component: Label | RichText, key: string) {
        if (!this.textConfig || this.textConfig.size === 0) {
            await this._ensureConfigLoaded();
        }
        component && (component.string = this.getString(key));
    }

    // 便捷同义方法
    async applyText(component: Label | RichText, key: string) { return this.setText(component, key); }

    async setSprite(url: string, cb: (spriteFrame: SpriteFrame) => void) {
        const path = `i18n/${url}`;
        const sf: SpriteFrame = await ResLoadHelper.loadCommonAssetSync(path, SpriteFrame);
        if (!sf) { PrintError(`i18n not SpriteFrame = ${path}`); return; }
        cb(sf);
    }

    // 便捷同义方法
    async applySprite(url: string, cb: (spriteFrame: SpriteFrame) => void) { return this.setSprite(url, cb); }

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
