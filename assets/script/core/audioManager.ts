/**
 * 星光消除游戏 - 音频管理系统
 * 负责背景音乐和音效的播放、控制和管理
 */

import { AudioClip, AudioSource, game, js, JsonAsset, Node } from "cc";
import { PrintError, PrintLog } from "../helpers/logHelper";
import { ResLoadHelper } from "../helpers/resLoadHelper";
import { DataStore, DataKey } from "../helpers/dataStore";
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

    private _evtHide = () => this._handleAppHide();
    private _evtShow = () => this._handleAppShow();

    protected onSetup(bindNode: Node) {
        this._audioVol = DataStore.getData(DataKey.Audio_Volume, 1.0);
        this._isHide = !this._audioVol;

        this._ensureSources(bindNode);

        // 前后台切换统一管理（使用具名回调，onDestroy 可解绑）
        App.event.on('hide', this._evtHide, this);
        App.event.on('show', this._evtShow, this);
    }

    private _ensureSources(node: Node) {
        this._bgAudio = (node.getComponent(AudioSource) || node.addComponent(AudioSource));
        this._bgAudio.volume = this._audioVol;
        this._bgAudio.loop = true;
        this._effectCtrlAudio = this._effectCtrlAudio || node.addComponent(AudioSource);
    }

    protected onDestroy() {
        // 解绑事件回调
        App.event.off('hide', this);
        App.event.off('show', this);

        this._bgAudio.destroy();
        delete this._bgAudio;

        this._effectCtrlAudio.destroy();
        delete this._effectCtrlAudio;
    }

    public keepPlay(): void {
        if (!this._bgAudio) return;
        if (this._audioVol > 0 && !this._bgAudio.playing) this._bgAudio.play();
    }

    // 兼容别名：与其他工程差异化的同时保留旧行为
    public ensureBgmPlaying(): void { this.keepPlay(); }

    /**
     * 播放声音
     * @param soundKey 
     * @param isInterrupt 是否可中断
     * @returns 
     */
    async play(soundKey: string, type: number = SoundType.Effect, isLoop: boolean = false, isInterrupt = false) {
        try {
            // if (this._isHide) return;
            const clip = await this._ensureClip(soundKey);
            if (!clip) return;
            this.playClip(soundKey, type, clip, isLoop, isInterrupt);
        } catch (e) {
            PrintError(`play audio failed: ${soundKey} ${(e as any)?.message ?? e}`);
        }
    }

    private playClip(soundCfg: string, type: number, clip: AudioClip, isLoop: boolean, isInterrupt = false) {
        // 先检查音乐/音效开关，避免不必要的操作
        if (!this._allowPlay(type)) {
            console.log(`[AudioManager] 音频已关闭，跳过播放: ${soundCfg}`);
            return;
        }

        PrintLog(`  播放声音 = ${soundCfg}`);

        if (isLoop) {
            // 背景音乐处理
            // 仅在未播放或切换曲目时才停止和重新播放
            if (this._bgAudio.clip !== clip || !this._bgAudio.playing) {
                console.log(`[AudioManager] 切换/启动背景音乐: ${soundCfg}`);
                this._setupBgm(clip);
                this._bgAudio.play();
            } else {
                console.log(`[AudioManager] 背景音乐已在播放，无需重复播放: ${soundCfg}`);
            }
        } else {
            // 音效处理
            if (isInterrupt && this._effectCtrlAudio.playing) this._effectCtrlAudio.stop();
            this._effectCtrlAudio.clip = clip;
            this._effectCtrlAudio.loop = false;
            this._effectCtrlAudio.play();
        }
    }

    private async _ensureClip(soundKey: string): Promise<AudioClip | null> {
        // 优先读缓存，再异步加载
        let clip = this._commonClipCache[soundKey];
        if (!clip) {
            clip = await ResLoadHelper.loadCommonAudioClip(soundKey);
            if (clip) this._commonClipCache[soundKey] = clip;
        }
        return clip ?? null;
    }

    private _allowPlay(type: number): boolean {
        const isMusic = (type === SoundType.Music);
        return isMusic ? this._isMusicOn() : this._isEffectOn();
    }

    private _isMusicOn(): boolean { return !!DataStore.getBooleanData(DataKey.Music_Status); }
    private _isEffectOn(): boolean { return !!DataStore.getBooleanData(DataKey.Music_Eff_Status); }

    private _handleAppHide() {
        this._isHide = true;
        this._bgAudio.stop();
    }

    private _handleAppShow() {
        this._isHide = false;
        this._audioVol > 0 && this._bgAudio.play();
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
        const vol = isOpen ? 1 : 0;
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
        if (this._effectCtrlAudio?.playing) this._effectCtrlAudio.stop();
    }


    public get isOpen(): boolean { return this._audioVol > 0; }


    /**
     * 设置音乐（效）音量
     * @param vol 音量
     */
    public setVolume(vol: number): void {
        const v = Math.max(0, Math.min(1, vol));
        this._bgAudio.volume = v;
        this._audioVol = v;
        DataStore.setData(DataKey.Audio_Volume, this._audioVol);
    };

    // 辅助语义：静音/取消静音（与 setMusicOpen 行为一致）
    public muteAll() { this.setMusicOpen(false); this.stopEffect(); }
    public unmuteAll() { this.setMusicOpen(true); this.keepPlay(); }

    /**
     * 获取音量，包括音乐和音效
     */
    public get volumes(): number { return this._audioVol; }
}
