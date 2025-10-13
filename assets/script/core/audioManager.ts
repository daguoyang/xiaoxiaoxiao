/**
 * 星光消除游戏 - 音频管理系统
 * 负责背景音乐和音效的播放、控制和管理
 */

import { AudioClip, AudioSource, game, js, JsonAsset, Node } from "cc";
import { PrintError, PrintLog } from "../helpers/logHelper";
import { ResLoadHelper } from "../helpers/resLoadHelper";
import { DataStore as StorageHelper, DataKey as StorageHelperKey } from "../helpers/dataStore";
import { App } from "./app";
import { SingletonClass } from "./InstanceManager";

/** 星光消除音频配置接口 */
interface StarlightAudioConfig {
    audioId: number,
    fileName: string,
    /** 音频类型: 1=背景音乐, 2=游戏音效, 3=UI音效 */
    audioType: number,
    shouldLoop: boolean,
    isPreloaded: boolean,
    volume?: number,
}

/** 星光消除音频类型枚举 */
export enum StarlightAudioType {
    BACKGROUND_MUSIC = 1,
    GAME_EFFECT = 2,
    UI_EFFECT = 3,
}

/** 传统音频类型枚举 - 向下兼容 */
export enum SoundType {
    Music = 1,
    Effect = 2,
}

/**
 * 星光消除音频管理器
 * 提供统一的音频播放、暂停、音量控制接口
 */
export class AudioManager extends SingletonClass<AudioManager> {
    /** 主音量控制 */
    private _masterVolume: number = 1.0;

    /** 应用是否在后台 */
    private _isAppInBackground: boolean = false;

    /** 音频管理器是否已初始化 */
    private _isInitialized: boolean = false;

    // 音频剪辑缓存系统
    private _audioClipCache: Map<string, AudioClip> = new Map();
    private _commonClipCache: { [key: string]: AudioClip } = {};

    /** 背景音乐播放器 */
    private _backgroundAudioSource: AudioSource = undefined;
    private _bgAudio: AudioSource = undefined;

    /** 音效播放器 */
    private _effectAudioSource: AudioSource = undefined;
    private _effectCtrlAudio: AudioSource = undefined;

    /** 音量控制 */
    private _audioVol: number = 1.0;

    /** 是否隐藏音频 */
    private _isHide: boolean = false;

    protected onSetup(bindNode: Node) {
        this._audioVol = StorageHelper.getData(StorageHelperKey.Audio_Volume, 1.0);
        this._isHide = !this._audioVol;

        this._bgAudio = (bindNode.getComponent(AudioSource) || bindNode.addComponent(AudioSource));
        this._bgAudio.volume = this._audioVol;
        this._effectCtrlAudio = bindNode.addComponent(AudioSource);

        App.event.on('hide', () => {
            this._isHide = true;
            this._bgAudio.stop();
        }, this);
        App.event.on('show', () => {
            this._isHide = false;
            this._audioVol > 0 && this._bgAudio.play();
        }, this);

    }

    protected onDestroy() {
        this._bgAudio.destroy();
        delete this._bgAudio;

        this._effectCtrlAudio.destroy();
        delete this._effectCtrlAudio;
    }

    public keepPlay(): void {
        if (this._bgAudio) {
            this._audioVol > 0 && !this._bgAudio.playing && this._bgAudio.play();
        }
    }

    /**
     * 播放声音
     * @param soundKey 
     * @param isInterrupt 是否可中断
     * @returns 
     */
    async play(soundKey: string, type: number = SoundType.Effect, isLoop: boolean = false, isInterrupt = false) {
        // if (this._isHide) return;
        const clip = await this._ensureClip(soundKey);
        if (!clip) return;
        this.playClip(soundKey, type, clip, isLoop, isInterrupt);
    }

    private playClip(soundCfg: string, type: number, clip: AudioClip, isLoop: boolean, isInterrupt = false) {
        // 背景音乐先保存下来
        if (isLoop) this._setupBgm(clip);

        // 音乐开关
        if ((type === SoundType.Music && !StorageHelper.getBooleanData(StorageHelperKey.Music_Status)) ||
            (type === SoundType.Effect && !StorageHelper.getBooleanData(StorageHelperKey.Music_Eff_Status))) {
            return;
        }

        PrintLog("  播放声音 = " + soundCfg);
        if (isLoop) {
            this._bgAudio.play();
        } else {
            // 可随时中断的音效
            this._effectCtrlAudio.clip = clip;
            this._effectCtrlAudio.loop = false;
            this._effectCtrlAudio.play();
        }
    }

    private async _ensureClip(soundKey: string): Promise<AudioClip | null> {
        let clip = this._commonClipCache[soundKey];
        if (clip) return clip;
        clip = await ResLoadHelper.loadCommonAudioClip(soundKey);
        if (clip) this._commonClipCache[soundKey] = clip;
        return clip ?? null;
    }

    private _setupBgm(clip: AudioClip) {
        this._bgAudio.stop();
        this._bgAudio.clip = clip;
        this._bgAudio.loop = true;
    }

    /**
     * 设置声音是否启用
     */
    private setMusicOpen(isOpen: boolean) {
        let vol = isOpen ? 1 : 0;
        this.setVolume(vol);
    }

    resumeMusic() {
        this.setMusicOpen(true)
        this._bgAudio.play();
    }

    stopMusic() {
        this.setMusicOpen(false)
        this._bgAudio.stop();
        this.stopEffect();
    }

    /**
     * 需要及时停止的音效单独处理
     */
    stopEffect() {
        this._effectCtrlAudio.stop();
    }


    public get isOpen(): boolean { return this._audioVol > 0; }


    /**
     * 设置音乐（效）音量
     * @param vol 音量
     */
    public setVolume(vol: number): void {
        this._bgAudio.volume = vol;
        this._audioVol = vol;
        StorageHelper.setData(StorageHelperKey.Audio_Volume, this._audioVol);
    };

    /**
     * 获取音量，包括音乐和音效
     */
    public get volumes(): number { return this._audioVol; }
}
