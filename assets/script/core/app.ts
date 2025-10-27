import { SingletonClass } from "./InstanceManager";
import { I18nManager } from "./i18nManager";
import { EventHub } from "./EventHub";
import { UIFlowController } from "./UIFlowController";
import { AudioManager, SoundType } from "./audioManager";
import { SubGameManager } from "./subGameManager";
import { PlatformManager } from "./platformManager";
import { UserInfo } from "./userInfo";
import { NoticeManager } from "./noticeManager";
import { DataStore } from "../helpers/dataStore";
import TimeManager from "./timeManager";
import { Tasks } from './taskManager';
import { SimpleHeartManager } from './simpleHeartManager';
import { PlayfieldEngine } from "../game/engine/PlayfieldEngine";
import { WxMgr } from "../wx/wxManager";
import { ViewName } from "../definitions/viewNameConst";
import { Node } from "cc";
import { GameServices, Services } from "./GameServices";

class GameApplication extends SingletonClass<GameApplication> {
    protected async onSetup(canvas: Node) {
        this._registerCoreServices();
        const { timerToken, heartToken } = this._registerAuxServices();
        this._setupSubsystems(canvas, timerToken, heartToken);
        DataStore.initData();
        // Initialize daily tasks (reset at local midnight)
        try { Tasks.setup(); } catch {}
        // 切换主题到 B 变体，便于可视验证（不影响 A 方案数据，可随时改回）
        try { DataStore.setData('Theme_Variant', 'B'); } catch {}
        WxMgr.init();
    }

    private _registerCoreServices() {
        Services.register(GameServices.tokens.User, UserInfo.acquire<UserInfo>(UserInfo));
        Services.register(GameServices.tokens.Platform, PlatformManager.acquire<PlatformManager>(PlatformManager));
        Services.register(GameServices.tokens.Events, EventHub.acquire<EventHub>(EventHub));
        Services.register(GameServices.tokens.Views, UIFlowController.acquire<UIFlowController>(UIFlowController));
        Services.register(GameServices.tokens.Audio, AudioManager.acquire<AudioManager>(AudioManager));
        Services.register(GameServices.tokens.I18n, I18nManager.acquire<I18nManager>(I18nManager));
        Services.register(GameServices.tokens.Notice, NoticeManager.acquire<NoticeManager>(NoticeManager));
        Services.register(GameServices.tokens.Engine, PlayfieldEngine.acquire<PlayfieldEngine>(PlayfieldEngine));
    }

    private _registerAuxServices() {
        const subGameToken = Symbol('SubGame');
        const timerToken = Symbol('Timer');
        const heartToken = Symbol('Heart');
        Services.register(subGameToken, SubGameManager.acquire<SubGameManager>(SubGameManager));
        Services.register(timerToken, TimeManager.acquire<TimeManager>(TimeManager));
        Services.register(heartToken, SimpleHeartManager.acquire<SimpleHeartManager>(SimpleHeartManager));
        return { subGameToken, timerToken, heartToken };
    }

    private _setupSubsystems(canvas: Node, timerToken: symbol, heartToken: symbol) {
        Services.get<UserInfo>(GameServices.tokens.User).setup();
        Services.get<AudioManager>(GameServices.tokens.Audio).setup(canvas);
        Services.get<UIFlowController>(GameServices.tokens.Views).setup(canvas);
        Services.get<TimeManager>(timerToken).setup();
        Services.get<SimpleHeartManager>(heartToken).setup();
        Services.get<PlayfieldEngine>(GameServices.tokens.Engine).setup();
    }

    get user() { return Services.get<UserInfo>(GameServices.tokens.User); }
    get platform() { return Services.get<PlatformManager>(GameServices.tokens.Platform); }
    get subGame() { return SubGameManager.acquire<SubGameManager>(SubGameManager); }
    get view() { return Services.get<UIFlowController>(GameServices.tokens.Views); }
    get event() { return Services.get<EventHub>(GameServices.tokens.Events); }
    get audio() { return Services.get<AudioManager>(GameServices.tokens.Audio); }
    get i18n() { return Services.get<I18nManager>(GameServices.tokens.I18n); }
    get notice() { return Services.get<NoticeManager>(GameServices.tokens.Notice); }
    get timer() { return TimeManager.acquire<TimeManager>(TimeManager); }
    get heartManager() { return SimpleHeartManager.acquire<SimpleHeartManager>(SimpleHeartManager); }
    get gameLogic() { return Services.get<PlayfieldEngine>(GameServices.tokens.Engine); }

    backHome(isStart: boolean = false, pageIdx: number = 2) {
        this.view.openView(ViewName.Single.eHomeView, isStart, pageIdx);
        this.audio.play('game_theme_music', SoundType.Music, true);
    }

    setBackLobby() {
        this.platform.changeOrientation(false);
    }

    evtResizeCallback() {
        // 窗口大小变化监听
    }
}

export const App: GameApplication = GameApplication.acquire<GameApplication>(GameApplication);
// 全局游戏引擎访问
window["GameEngine"] = App;



