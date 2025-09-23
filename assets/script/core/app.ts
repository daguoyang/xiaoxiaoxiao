import { SingletonClass } from "./singletonClass";
import { I18nManager } from "./i18nManager";
import { EventHub } from "./EventHub";
import { UIFlowController } from "./UIFlowController";
import { AudioManager, SoundType } from "./audioManager";
import { SubGameManager } from "./subGameManager";
import { PlatformManager } from "./platformManager";
import { UserInfo } from "./userInfo";
import { NoticeManager } from "./noticeManager";
import { StorageHelper } from "../helpers/storageHelper";
import TimeManager from "./timeManager";
import { SimpleHeartManager } from './simpleHeartManager';
import { PlayfieldEngine } from "../game/engine/PlayfieldEngine";
import { WxMgr } from "../wx/wxManager";
import { ViewName } from "../definitions/viewNameConst";
import { Node } from "cc";
import { GameServices, Services } from "./GameServices";

class GameApplication extends SingletonClass<GameApplication> {
    protected async onInit(canvas: Node) {
        Services.register(GameServices.tokens.User, UserInfo.getInstance<UserInfo>(UserInfo));
        Services.register(GameServices.tokens.Platform, PlatformManager.getInstance<PlatformManager>(PlatformManager));
        Services.register(GameServices.tokens.Events, EventHub.getInstance<EventHub>(EventHub));
        Services.register(GameServices.tokens.Views, UIFlowController.getInstance<UIFlowController>(UIFlowController));
        Services.register(GameServices.tokens.Audio, AudioManager.getInstance<AudioManager>(AudioManager));
        Services.register(GameServices.tokens.I18n, I18nManager.getInstance<I18nManager>(I18nManager));
        Services.register(GameServices.tokens.Notice, NoticeManager.getInstance<NoticeManager>(NoticeManager));
        Services.register(GameServices.tokens.Engine, PlayfieldEngine.getInstance<PlayfieldEngine>(PlayfieldEngine));

        const subGameToken = Symbol('SubGame');
        const timerToken = Symbol('Timer');
        const heartToken = Symbol('Heart');
        Services.register(subGameToken, SubGameManager.getInstance<SubGameManager>(SubGameManager));
        Services.register(timerToken, TimeManager.getInstance<TimeManager>(TimeManager));
        Services.register(heartToken, SimpleHeartManager.getInstance<SimpleHeartManager>(SimpleHeartManager));

        Services.get<UserInfo>(GameServices.tokens.User).init();
        Services.get<AudioManager>(GameServices.tokens.Audio).init(canvas);
        Services.get<UIFlowController>(GameServices.tokens.Views).init(canvas);
        Services.get<TimeManager>(timerToken).init();
        Services.get<SimpleHeartManager>(heartToken).init();
        Services.get<PlayfieldEngine>(GameServices.tokens.Engine).init();

        StorageHelper.initData();
        WxMgr.init();
    }

    get user() { return Services.get<UserInfo>(GameServices.tokens.User); }
    get platform() { return Services.get<PlatformManager>(GameServices.tokens.Platform); }
    get subGame() { return SubGameManager.getInstance<SubGameManager>(SubGameManager); }
    get view() { return Services.get<UIFlowController>(GameServices.tokens.Views); }
    get event() { return Services.get<EventHub>(GameServices.tokens.Events); }
    get audio() { return Services.get<AudioManager>(GameServices.tokens.Audio); }
    get i18n() { return Services.get<I18nManager>(GameServices.tokens.I18n); }
    get notice() { return Services.get<NoticeManager>(GameServices.tokens.Notice); }
    get timer() { return TimeManager.getInstance<TimeManager>(TimeManager); }
    get heartManager() { return SimpleHeartManager.getInstance<SimpleHeartManager>(SimpleHeartManager); }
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

export const App: GameApplication = GameApplication.getInstance<GameApplication>(GameApplication);
// 全局游戏引擎访问
window["GameEngine"] = App;



