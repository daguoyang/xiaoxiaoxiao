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
    /** 当前选择的语言 */
    private _currentLanguage: string = StarlightLanguage.SIMPLIFIED_CHINESE;

    /** 文本组件注册表 */
    private _registeredTextComponents: Set<Component> = new Set();

    /** 图片组件注册表 */
    private _registeredImageComponents: Set<Component> = new Set();

    /** 语言配置缓存 */
    private _languageConfigCache: Map<string, any> = new Map();

    /** 参数替换模板数组 - 星光消除版本 */
    private _parameterTemplates = [
        "{param1}", "{param2}", "{param3}", "{param4}",
        "{param5}", "{param6}", "{param7}", "{param8}"
    ];

    protected async onSetup(lang: string) {
        // this.loadLuanguageCfg();
        // this.updateLanguage();
    }

    setLanguage(lan: string) {
        this.curLang = lan;
        this.updateLanguage();
    }

    /** 多语言测试调通，先留着 */
    async loadLuanguageCfg() {
        return new Promise(async resolve => {
            let language = await ResLoadHelper.loadCommonAssetSync("config/language", JsonAsset);
            PrintLog(language.json);
            this.textConfig = new Map(language.json);
            this.updateLanguage();
            resolve("");
        });
    }

    protected onDestroy(): void {
        this.textComponent.length = 0;
        this.imgComponent.length = 0;
        this.textConfig.clear();
    }

    updateLanguage() {
        for (let it of this.textComponent) {
            const cmpt = it.getComponent(i18nLabel);
            (isValid(cmpt) && isValid(cmpt.node)) && cmpt.reset();
        }
        for (let it of this.imgComponent) {
            const cmpt = it.getComponent(i18nSprite);
            (isValid(cmpt) && isValid(cmpt.node)) && cmpt.reset();
        }
    }

    register(target: Component) {
        if (!isValid(target)) return;
        const arr: Component[] = !!target.getComponent(Label) ? this.textComponent : this.imgComponent;
        arr.indexOf(target) === -1 && arr.push(target);
    }

    unregister(target: Component) {
        if (!isValid(target)) return;
        const arr: Component[] = target instanceof Label ? this.textComponent : this.imgComponent;
        let idx = arr.indexOf(target);
        idx !== -1 && arr.splice(idx, 1);
    }

    getString(key: string, ...args): string {
        if (!this.textConfig) return '';

        const obj = this.textConfig.get(key);
        if (!obj) {
            console.warn(`i18nMgr.getString(${key}) is error.`);
            return '';
        }
        let text = obj[this.curLang];
        args.forEach((param, i) => {
            text = text.replace(this.replaceArr[i], param);
        })
        return text;
    }

    async setText(component: Label | RichText, key: string) {
        if (!this.textConfig) {
            await this.loadLuanguageCfg();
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

    getLanguage() {
        return this.curLang;
    }
}