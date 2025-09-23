import { AudioClip, AudioSource, game, js, Node } from "cc";
import { PrintLog } from "../helpers/logHelper";
import { ResLoadHelper } from "../helpers/resLoadHelper";
import { StorageHelper, StorageHelperKey } from "../helpers/storageHelper";
import { App } from "./app";
import { SingletonClass } from "./singletonClass";

export enum AudioChannel {
    BGM = 1,
    SFX = 2,
}

export class SoundSystem extends SingletonClass<SoundSystem> {
    private _masterVolume: number = 1.0;
    private _isAppInBackground: boolean = false;

    private _clipRegistry: Record<number, AudioClip> = js.createMap();

    private _bgmAudioSource: AudioSource = null;
    private _sfxAudioSource: AudioSource = null;

    protected onInit(bindNode: Node) {
        this._masterVolume = StorageHelper.getData(StorageHelperKey.Audio_Volume, 1.0);
        this._isAppInBackground = !this._masterVolume;

        this._bgmAudioSource = (bindNode.getComponent(AudioSource) || bindNode.addComponent(AudioSource));
        this._bgmAudioSource.volume = this._masterVolume;
        this._sfxAudioSource = bindNode.addComponent(AudioSource);

        App.event.on('hide', () => {
            this._isAppInBackground = true;
            this._bgmAudioSource.stop();
        }, this);
        App.event.on('show', () => {
            this._isAppInBackground = false;
            this._masterVolume > 0 && this._bgmAudioSource.play();
        }, this);
    }

    protected onDestroy() {
        this._bgmAudioSource.destroy();
        this._bgmAudioSource = null;

        this._sfxAudioSource.destroy();
        this._sfxAudioSource = null;
    }

    public resumeBGM(): void {
        if (this._bgmAudioSource) {
            this._masterVolume > 0 && !this._bgmAudioSource.playing && this._bgmAudioSource.play();
        }
    }

    async playAudio(soundKey: string, channel: AudioChannel = AudioChannel.SFX, isLoop: boolean = false) {
        let clip: AudioClip = this._clipRegistry[soundKey];
        if (!clip) {
            clip = await ResLoadHelper.loadCommonAudioClip(soundKey);
            this._clipRegistry[soundKey] = clip;
        }
        if (!clip) {
            return;
        }
        this._playClipInternal(soundKey, channel, clip, isLoop);
    }

    private _playClipInternal(soundName: string, channel: AudioChannel, clip: AudioClip, isLoop: boolean) {
        if (isLoop) {
            this._bgmAudioSource.stop();
            this._bgmAudioSource.clip = clip;
            this._bgmAudioSource.loop = true;
        }

        const isMusicEnabled = StorageHelper.getBooleanData(StorageHelperKey.Music_Status);
        if (channel === AudioChannel.BGM && !isMusicEnabled) {
            return;
        }
        const areEffectsEnabled = StorageHelper.getBooleanData(StorageHelperKey.Music_Eff_Status);
        if (channel === AudioChannel.SFX && !areEffectsEnabled) {
            return;
        }

        PrintLog(`Playing audio: ${soundName}`);
        if (isLoop) {
            this._bgmAudioSource.play();
        } else {
            this._sfxAudioSource.clip = clip;
            this._sfxAudioSource.loop = false;
            this._sfxAudioSource.play();
        }
    }

    private _setAudioActive(isActive: boolean) {
        const volume = isActive ? 1 : 0;
        this.setMasterVolume(volume);
    }

    public unmute() {
        this._setAudioActive(true);
        this._bgmAudioSource.play();
    }

    public muteAll() {
        this._setAudioActive(false);
        this._bgmAudioSource.stop();
        this.stopAllEffects();
    }

    public stopAllEffects() {
        this._sfxAudioSource.stop();
    }

    public get isUnmuted(): boolean {
        return this._masterVolume > 0;
    }

    public setMasterVolume(volume: number): void {
        this._bgmAudioSource.volume = volume;
        this._masterVolume = volume;
        StorageHelper.setData(StorageHelperKey.Audio_Volume, this._masterVolume);
    }

    public get masterVolume(): number {
        return this._masterVolume;
    }
}