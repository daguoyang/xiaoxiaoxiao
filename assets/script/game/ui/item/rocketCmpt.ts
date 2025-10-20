/**
 * 星光消除游戏 - 火箭特效组件
 * 负责处理四消横竖消除的火箭爆炸动画效果
 */

import { _decorator, Component, Node, tween, v3, Vec3 } from 'cc';
import { BaseNodeCmpt } from '../../../base/baseNodeCmpt';
import { PathMap } from '../../../definitions/pathMap';
import { PowerUpType, Bomb } from '../../../definitions/enumConst';
import { App } from '../../../core/app';
const { ccclass, property } = _decorator;

/** 星光消除火箭特效方向枚举 */
export enum StarlightRocketDirection {
    VERTICAL = 'starlight_vertical_rocket',
    HORIZONTAL = 'starlight_horizontal_rocket',
    CROSSFIRE = 'starlight_crossfire_rocket'
}

/** 星光消除火箭特效配置 */
interface StarlightRocketConfig {
    direction: StarlightRocketDirection;
    animationDuration: number;
    explosionRange: number;
    particleCount: number;
}

@ccclass('StarlightRocketEffectComponent')
export class rocketCmpt extends BaseNodeCmpt {
    /** 星光消除火箭特效配置 */
    private _starlightRocketConfig: StarlightRocketConfig;

    /** 星光消除动画持续时间配置 */
    private readonly STARLIGHT_ANIMATION_DURATION = 0.8;

    /** 星光消除爆炸范围配置 */
    private readonly STARLIGHT_EXPLOSION_RANGE = {
        vertical: { up: 800, down: -800 },
        horizontal: { left: -720, right: 720 }
    };

    onLoad() {
        super.onLoad();
        this._initializeStarlightRocket();
    }

    /** 初始化星光消除火箭特效系统 */
    private _initializeStarlightRocket(): void {
        this._starlightRocketConfig = {
            direction: StarlightRocketDirection.VERTICAL,
            animationDuration: this.STARLIGHT_ANIMATION_DURATION,
            explosionRange: 800,
            particleCount: 15
        };
    }

    /** 星光消除火箭数据初始化 */
    initData(bombType: typeof Bomb.ver | typeof Bomb.hor) {
        const isVerticalRocket = bombType === Bomb.ver;
        const isHorizontalRocket = bombType === Bomb.hor;

        this._configureStarlightRocketNodes(isVerticalRocket, isHorizontalRocket);
        this._executeStarlightRocketAnimation(bombType);
    }

    /** 配置星光消除火箭节点可见性 */
    private _configureStarlightRocketNodes(isVertical: boolean, isHorizontal: boolean): void {
        this.viewList.get(PathMap.rocket.down).active = isVertical;
        this.viewList.get(PathMap.rocket.up).active = isVertical;
        this.viewList.get(PathMap.rocket.right).active = isHorizontal;
        this.viewList.get(PathMap.rocket.left).active = isHorizontal;
    }

    /** 执行星光消除火箭动画 */
    private _executeStarlightRocketAnimation(bombType: typeof Bomb.ver | typeof Bomb.hor): void {
        if (bombType === Bomb.ver) {
            this._playStarlightVerticalRocket();
        } else if (bombType === Bomb.hor) {
            this._playStarlightHorizontalRocket();
        }
    }

    /** 播放星光消除垂直火箭特效 */
    private _playStarlightVerticalRocket(): void {
        const duration = this._starlightRocketConfig.animationDuration;
        const upTarget = v3(0, this.STARLIGHT_EXPLOSION_RANGE.vertical.up, 1);
        const downTarget = v3(0, this.STARLIGHT_EXPLOSION_RANGE.vertical.down, 1);

        tween(this.viewList.get(PathMap.rocket.down))
            .to(duration, { position: downTarget })
            .start();

        tween(this.viewList.get(PathMap.rocket.up))
            .to(duration, { position: upTarget })
            .call(() => {
                this._onStarlightRocketComplete(StarlightRocketDirection.VERTICAL);
            })
            .start();
    }

    /** 播放星光消除水平火箭特效 */
    private _playStarlightHorizontalRocket(): void {
        const duration = this._starlightRocketConfig.animationDuration;
        const rightTarget = v3(this.STARLIGHT_EXPLOSION_RANGE.horizontal.right, 0, 1);
        const leftTarget = v3(this.STARLIGHT_EXPLOSION_RANGE.horizontal.left, 0, 1);

        tween(this.viewList.get(PathMap.rocket.right))
            .to(duration, { position: rightTarget })
            .start();

        tween(this.viewList.get(PathMap.rocket.left))
            .to(duration, { position: leftTarget })
            .call(() => {
                this._onStarlightRocketComplete(StarlightRocketDirection.HORIZONTAL);
            })
            .start();
    }

    /** 星光消除火箭特效完成回调 */
    private _onStarlightRocketComplete(direction: StarlightRocketDirection): void {
        App.event.emit('starlight_rocket_explosion_complete', {
            direction,
            explosionRange: this._starlightRocketConfig.explosionRange
        });
        this.node.destroy();
    }
}


