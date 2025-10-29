import { _decorator, Node, isValid, UITransform, ScrollView, Layout, Widget, Vec3, Mask, Sprite } from 'cc';
import { EDITOR } from 'cc/env';
import { BaseViewCmpt } from '../../base/baseViewCmpt';
import { PathMap } from '../../definitions/pathMap';
import { NavigationIndex, PageIndex } from '../../definitions/enumConst';
import { EventName } from '../../definitions/eventName';
import { LevelConfig } from '../../definitions/levelConfig';
import { ViewName } from '../../definitions/viewNameConst';
import { App } from '../../core/app';
import { CocosHelper } from '../../helpers/cocosHelper';
import { GlobalFuncHelper } from '../../helpers/globalFuncHelper';
import { DataStore, DataKey } from '../../helpers/dataStore';
import { ThemeManager } from '../../core/themeManager';
import { getChild } from '../../definitions/nodeNames';
import { CenterSnapCarousel } from './components/centerSnapCarousel';
import { CircleRingSelector } from './components/circleRingSelector';
const { ccclass, property, executeInEditMode } = _decorator;

@ccclass('settingViewCmpt')
@executeInEditMode(true)
export class GameConfigController extends BaseViewCmpt {
    @property({ tooltip: '是否启用自动布局（关闭后可在 Creator 中自由调大小/位置）' })
    enableAutoLayout: boolean = false;

    @property({ tooltip: '轮播中心项放大倍率' })
    carouselFocusScale: number = 1.12;

    @property({ tooltip: '轮播两侧项缩放' })
    carouselSideScale: number = 0.85;

    @property({ tooltip: '轮播吸附动画时长（秒）' })
    carouselSnapDuration: number = 0.2;

    @property({ tooltip: '焦点影响范围（相对视口宽度比例）' })
    carouselFocusRangeRatio: number = 0.45;

    @property({ tooltip: '启用头像轮播的居中吸附与缩放高亮' })
    enableCarouselSnap: boolean = true;

    @property({ tooltip: '覆盖 content 的 Layout 间距/内边距（默认否，方便你在 Creator 手调）' })
    overwriteLayoutMetrics: boolean = false;

    @property({ tooltip: '启用中心缩放高亮（关闭则仅吸附，不缩放）' })
    enableCarouselScaling: boolean = true;

    @property({ tooltip: '轮播视窗宽度占父节点百分比' })
    carouselViewWidthPercent: number = 0.92;

    @property({ tooltip: '轮播视窗高度（像素）' })
    carouselViewHeight: number = 220;

    @property({ tooltip: '编辑器中也预览自动布局（所见即所得）' })
    previewInEditor: boolean = true;
    
    @property({ tooltip: '使用圆环选择器替代横向轮播' })
    useRingSelector: boolean = true;
    
    @property({ tooltip: '圆环半径（像素）' })
    ringRadius: number = 260;

    @property({ tooltip: '圆环中心X偏移（像素，正数向右）' })
    ringCenterOffsetX: number = 0;

    @property({ tooltip: '圆环中心Y偏移（像素，正数向上）' })
    ringCenterOffsetY: number = 0;

    @property({ tooltip: '若场景/预制体中已手动放置 RingRoot，则保留其 Transform，不强行改位置/尺寸' })
    ringUseEditorTransform: boolean = true;

    // 编辑器便捷开关：一键将 ScrollView 中的头像迁移到 RingRoot 下，并隐藏 ScrollView
    @property({ tooltip: '编辑器一次性转换：把头像从 ScrollView 迁移到 RingRoot（保存后生效为预制体结构）' })
    convertToRingOnce: boolean = false;

    // 编辑器自动转换：若未存在 RingRoot，且检测到老的 9 宫格结构，则自动迁移一次
    @property({ tooltip: '编辑器自动：若缺少 RingRoot 则自动迁移一次（打开场景/预制体时执行），无需手动勾选' })
    autoConvertInEditor: boolean = true;
    private lbName: Node = null;
    private lbHeart: Node = null;
    private head: Node = null;
    private content: Node = null;
    private _layoutApplied = false;
    private _ringRoot: Node | null = null;
    private _ringBoard: Node | null = null;
    @property({ tooltip: '编辑器：强制立即重新搭建椭圆与背景板（勾一次即可）' })
    forceSetupNow: boolean = false;
    onLoad() {
        for (let i = 1; i < 10; i++) {
            this[`onSelectHead${i}`] = this.onClickHead.bind(this);
            // 兼容按钮绑定系统
            this[`onClick_head${i}`] = this.onClickHead.bind(this);
        }
        super.onLoad();
        this.lbName = this.viewList.get(PathMap.setting.lbName);
        this.lbHeart = this.viewList.get(PathMap.setting.lbHeart);
        this.content = this.viewList.get(PathMap.setting.content);
        this.head = this.viewList.get(PathMap.setting.head);
        this.updateOperateStatus();

        // 应用二风格（仅当开关打开）
        ThemeManager.apply('ui2/inGameOptions', this.node);

        // 监听体力更新事件
        App.event.on(EventName.Game.HeartUpdate, this.updateHeartInfo, this);

        // 监听用户信息更新事件
        App.event.on(EventName.User.InfoUpdate, this.onUserInfoUpdate, this);

        // 可选：应用自适应布局
        if (this.enableAutoLayout || (EDITOR && this.previewInEditor)) {
            this.scheduleOnce(() => this.applyAutoLayoutSafely(), 0);
        }

        // 选择展示模式
        if (this.useRingSelector) {
            this.setupRingSelector();
        } else {
            // 增强：横向轮播吸附与缩放高亮
            this.setupCarouselBehavior();
        }

        this.runEditorAutoConvertGate();
    }

    onEnable() {
        this.runEditorAutoConvertGate();
    }

    update() {
        // 支持在检查器里“临时勾选一次”触发转换（不依赖 onLoad 时机）
        if (EDITOR && this.convertToRingOnce) {
            try { this.editorConvertChildrenToRingRoot(); }
            finally { this.convertToRingOnce = false; }
        }
        // 若编辑器中看不到 RingRoot/背景板，可勾选 forceSetupNow 或自动补建
        if (EDITOR && (this.forceSetupNow || !this.node.getChildByName('RingRoot'))) {
            try {
                this._createRingRootIfMissing();
                if (this._ringRoot) this._ensureRingBoard(this._ringRoot);
            } finally {
                this.forceSetupNow = false;
            }
        }
    }

    private runEditorAutoConvertGate() {
        if (!EDITOR) return;
        // 编辑器内：一键迁移到 RingRoot（修改场景/预制体结构）
        if (this.convertToRingOnce) {
            try { this.editorConvertChildrenToRingRoot(); }
            finally { this.convertToRingOnce = false; }
        }
        // 自动迁移（无感执行）
        if (this.autoConvertInEditor) {
            const hasRing = !!this.node.getChildByName('RingRoot');
            const hasOld = !!this.content?.children?.length;
            if (!hasRing && hasOld) {
                this.editorConvertChildrenToRingRoot();
            }
        }
    }

    updateOperateStatus() {
        if (this.viewList.get(PathMap.setting.btnSoundOff)) {
            this.viewList.get(PathMap.setting.btnSoundOff).active = !DataStore.getBooleanData(DataKey.Music_Eff_Status);
            this.viewList.get(PathMap.setting.btnMusicOff).active = !DataStore.getBooleanData(DataKey.Music_Status);
        } else {
            this.viewList.get(PathMap.setting.btnSoundOffAlt).active = !DataStore.getBooleanData(DataKey.Music_Eff_Status);
            this.viewList.get(PathMap.setting.btnMusicOffAlt).active = !DataStore.getBooleanData(DataKey.Music_Status);
        }
        this.updateHeartInfo();
        this.updateUserDisplayName();
        this.updateHead();
        const curIcon = (App as any)?.user?.rankData?.icon ?? 1;
        this.updateHeadInfo(`head${curIcon}`)
    }

    loadExtraData() {
        App.audio.play('interface_popup_sound');
    }

    updateHead() {
        if (!this.head) return;
        const icon = (App as any)?.user?.rankData?.icon ?? 1;
        CocosHelper.updateUserHeadSpriteAsync(this.head, icon);
    }

    onToggleSound() { this.toggleSetting(DataKey.Music_Eff_Status); }
    onToggleMusic() { this.toggleSetting(DataKey.Music_Status); }

    private toggleSetting(key: string) {
        App.audio.play('ui_touch_feedback');
        DataStore.setBooleanData(key, !DataStore.getBooleanData(key));
        this.updateOperateStatus();
    }

    onClickHead(btn: Node) {
        App.audio.play('ui_touch_feedback');
        this.updateHeadInfo(btn.name);
        const icon = this._parseIconName(btn.name);
        App.user.rankData.icon = icon;
        GlobalFuncHelper.setIcon(icon);
        this.updateHead();
        App.event.emit(EventName.Game.UpdateAvatar, icon);
    }

    private _parseIconName(name: string): number {
        const d = name.match(/(\d+)$/);
        return d ? +d[1] : 0;
    }
    
    /** 更新体力显示 - 设置页面只显示数量 */
    updateHeartInfo() {
        if (!this.viewList || !isValid(this.node)) {
            console.warn('设置组件已销毁，跳过 updateHeartInfo');
            return;
        }
        
        if (this.lbHeart) {
            const currentHeart = App.heartManager.getCurrentHeart();
            CocosHelper.updateLabelText(this.lbHeart, `x${currentHeart}`);
        }
    }
    
    /**
     * 用户信息更新处理
     * @param data 用户信息数据
     */
    onUserInfoUpdate(data: any) {
        console.log('设置页面收到用户信息更新:', data);
        this.updateUserDisplayName();
    }

    /**
     * 更新用户名显示
     */
    updateUserDisplayName() {
        if (!this.lbName) return;
        const userName = ((App as any)?.user?.rankData?.name) || "Summer";
        CocosHelper.updateLabelText(this.lbName, userName);
    }

    onDestroy() {
        super.onDestroy();
        App.event.off(EventName.Game.HeartUpdate, this);
        App.event.off(EventName.User.InfoUpdate, this);
    }

    /**
     * 包装一层，确保节点可用时再布局，且只执行一次。
     */
    private applyAutoLayoutSafely() {
        if (this._layoutApplied) return;
        try {
            this.applyAutoLayout();
            this._layoutApplied = true;
        } catch (e) {
            console.warn('applyAutoLayout failed:', e);
        }
    }

    /** 为头像 ScrollView 安装居中吸附与缩放高亮行为，不改变你在编辑器设定的尺寸与位置 */
    private setupCarouselBehavior() {
        if (!this.enableCarouselSnap) return;
        const contentNode = this.content;
        if (!contentNode || !isValid(contentNode)) return;
        const viewNode = contentNode.parent;
        const scrollNode = viewNode?.parent;
        if (!scrollNode) return;
        const sv = scrollNode.getComponent(ScrollView);
        if (!sv) return;
        sv.horizontal = true;
        sv.vertical = false;
        sv.inertia = true;
        sv.elastic = true;

        // 保证 Layout 为水平容器，避免子项互相遮挡
        let layout = contentNode.getComponent(Layout);
        if (!layout) layout = contentNode.addComponent(Layout);
        layout.type = Layout.Type.HORIZONTAL;
        layout.resizeMode = Layout.ResizeMode.CONTAINER;
        const baseW = (scrollNode.getComponent(UITransform)?.width || 600);
        const minSpacing = Math.max(16, Math.floor(baseW * 0.04));
        const minPadding = Math.max(20, Math.floor(baseW * 0.06));
        if (this.overwriteLayoutMetrics) {
            layout.spacingX = minSpacing;
            layout.paddingLeft = layout.paddingRight = minPadding;
        } else {
            // 至少保证最小间距和左右内边距，避免裁切与难以滑动
            layout.spacingX = Math.max(layout.spacingX, minSpacing);
            layout.paddingLeft = Math.max(layout.paddingLeft, minPadding);
            layout.paddingRight = Math.max(layout.paddingRight, minPadding);
        }
        layout.updateLayout();

        // 视窗尺寸：确保显示完整且可滚动
        const rootUi = this.node.getComponent(UITransform);
        const viewUi = viewNode.getComponent(UITransform) || viewNode.addComponent(UITransform);
        const scrollUi = scrollNode.getComponent(UITransform) || scrollNode.addComponent(UITransform);
        if (rootUi) {
            const W = rootUi.width;
            const vw = Math.floor(Math.max(320, Math.min(W, W * Math.max(0.6, Math.min(0.98, this.carouselViewWidthPercent)))));
            const vh = Math.floor(Math.max(140, this.carouselViewHeight));
            viewUi.width = vw; viewUi.height = vh;
            scrollUi.width = vw; scrollUi.height = vh;
        }

        // 确保 view 有 Mask，避免超出裁剪
        if (!viewNode.getComponent(Mask)) viewNode.addComponent(Mask);

        // 安装 CenterSnapCarousel（参数可在代码里改默认值；不覆盖位置大小）
        let snap = scrollNode.getComponent(CenterSnapCarousel);
        if (!snap) snap = scrollNode.addComponent(CenterSnapCarousel);
        snap.scrollView = sv;
        snap.focusScale = this.carouselFocusScale;   // 居中项完整显示
        snap.sideScale = this.carouselSideScale;      // 两侧略小，避免重叠
        snap.snapDuration = this.carouselSnapDuration;
        snap.focusRangeRatio = this.carouselFocusRangeRatio;
        snap.enableScaling = this.enableCarouselScaling;
        snap.enableSnap = this.enableCarouselSnap;

        // 归一子项锚点和Y坐标，避免多行错层
        contentNode.children.forEach((child) => {
            const ui = child.getComponent(UITransform);
            if (ui) { ui.anchorX = 0.5; ui.anchorY = 0.5; }
            if (child.position.y !== 0) {
                child.setPosition(new Vec3(child.position.x, 0, child.position.z));
            }
        });
    }

    /** 将头像条目改造成圆环选择器（不依赖 ScrollView） */
    private setupRingSelector() {
        const contentNode = this.content;
        if (!contentNode || !isValid(contentNode)) return;
        const viewNode = contentNode.parent;
        const scrollNode = viewNode?.parent;
        // 隐藏原 ScrollView，避免裁剪与遮挡
        if (scrollNode) scrollNode.active = false;

        // 创建一个新的容器承载圆环
        let ringRoot = this.node.getChildByName('RingRoot');
        if (!ringRoot) {
            ringRoot = new Node('RingRoot');
            this.node.addChild(ringRoot);
            ringRoot.addComponent(UITransform);
        }
        this._ringRoot = ringRoot;
        const rootUi = this.node.getComponent(UITransform);
        const ringUi = ringRoot.getComponent(UITransform);
        const W = rootUi?.width || 720;
        const H = rootUi?.height || 1280;
        const ringH = Math.min(H * 0.42, 520);
        if (!this.ringUseEditorTransform || ringRoot.parent !== this.node || ringRoot.getPosition().length() === 0) {
            ringUi.width = W;
            ringUi.height = ringH;
            // 默认放在页面中部偏上，可通过偏移微调
            ringRoot.setPosition(new Vec3(this.ringCenterOffsetX, H * 0.06 + this.ringCenterOffsetY, 0));
        } else {
            // 使用编辑器里用户手动设置的位置与大小，仅更新最小高度以避免零尺寸
            if (ringUi.width <= 0) ringUi.width = W;
            if (ringUi.height <= 0) ringUi.height = ringH;
        }

        // 将原 content 的子项迁移到圆环容器下
        const items = contentNode.children.slice();
        items.forEach((c) => { c.parent = ringRoot; });

        // 安装圆环组件
        let ring = ringRoot.getComponent(CircleRingSelector);
        if (!ring) ring = ringRoot.addComponent(CircleRingSelector);
        ring.radius = Math.max(120, this.ringRadius);
        ring.focusScale = Math.max(0.5, this.carouselFocusScale);
        ring.sideScale = Math.max(0.2, this.carouselSideScale);
        ring.rotateDuration = Math.max(0.1, this.carouselSnapDuration);
        ring.topAngleDeg = 90; // 顶部槽位（y 轴向上为正）
        // 新布局参数（椭圆 + 上半弧 + 透视）
        (ring as any).useHalfArc = false; // 改回完整椭圆
        (ring as any).halfArcRangeDeg = 240; // 预留参数
        (ring as any).radiusXPercent = 0.38;
        (ring as any).radiusYPercent = 0.26;
        (ring as any).perspectiveY = 1.0;
        (ring as any).falloffPower = 1.6;
        (ring as any).enableOuterFrame = false;

        // 背景板：样式参考顶部 functionbg-004
        this._ensureRingBoard(ringRoot);

        // 初始刷新一次高亮
        this.scheduleOnce(() => {
            ring.relayout();
            const curIcon = (App as any)?.user?.rankData?.icon ?? 1;
            const name = `head${curIcon}`;
            // 使用组件内部的排序与过滤获取索引，避免 SelectionSlot 干扰
            const idx = ring.getIndexByName ? (ring as any).getIndexByName(name) : -1;
            if (idx >= 0) {
                this.updateHeadInfo(name);
                ring.setIndexImmediate(idx);
                const iconNum = this._parseIconName(name);
                try { (App as any).user = (App as any).user || {}; (App as any).user.rankData = (App as any).user.rankData || {}; (App as any).user.rankData.icon = iconNum; } catch {}
                this.updateHead();
            } else {
                // 没找到时，默认第一个
                ring.setIndexImmediate(0);
                const internalIdx0Name = ((ringRoot.children.find(n=>n.name.startsWith('head')))?.name) || 'head1';
                const iconNum = this._parseIconName(internalIdx0Name);
                try { (App as any).user = (App as any).user || {}; (App as any).user.rankData = (App as any).user.rankData || {}; (App as any).user.rankData.icon = iconNum; } catch {}
                this.updateHeadInfo(internalIdx0Name);
                this.updateHead();
            }
        }, 0);
    }

    private _ensureRingBoard(ringRoot: Node) {
        const rootUi = this.node.getComponent(UITransform);
        if (!rootUi) return;
        let board = this._ringBoard || this.node.getChildByName('ringBoard');
        if (!board) { board = new Node('ringBoard'); this.node.addChild(board); }
        this._ringBoard = board;
        const ui = board.getComponent(UITransform) || board.addComponent(UITransform);
        const sp = board.getComponent(Sprite) || board.addComponent(Sprite);
        sp.type = Sprite.Type.SLICED; sp.sizeMode = Sprite.SizeMode.CUSTOM;

        // 取顶部板子的 spriteFrame 作为样式
        const topBg = this.node.getChildByName('functionbg-004');
        const topSp = topBg?.getComponent(Sprite);
        if (topSp?.spriteFrame) sp.spriteFrame = topSp.spriteFrame;
        else {
            // 兜底：通用 pop 背景
            try { CocosHelper.updateCommonSpriteSync(board, 'popbg/common'); } catch {}
        }

        // 尺寸与位置：包裹住 ringRoot，左右留白 40，上下留白 28
        const rui = ringRoot.getComponent(UITransform);
        const padX = 40, padY = 28;
        if (rui) {
            ui.width = Math.floor(rui.width + padX * 2);
            ui.height = Math.floor(rui.height + padY * 2);
            const p = ringRoot.position;
            board.setPosition(new Vec3(p.x, p.y, 0));
        }
        // 背在 ringRoot 之下
        try { board.setSiblingIndex(Math.max(0, ringRoot.getSiblingIndex() - 1)); } catch {}
    }

    // 在编辑器或运行时，若没有旧 ScrollView，也创建一个基本的 RingRoot 供你实时预览
    private _createRingRootIfMissing() {
        let ringRoot = this.node.getChildByName('RingRoot');
        if (!ringRoot) {
            ringRoot = new Node('RingRoot');
            this.node.addChild(ringRoot);
            ringRoot.addComponent(UITransform);
        }
        this._ringRoot = ringRoot;
        const ringUi = ringRoot.getComponent(UITransform)!;
        const rootUi = this.node.getComponent(UITransform);
        const W = rootUi?.width || 720;
        const H = rootUi?.height || 1280;
        if (ringUi.width <= 1) ringUi.width = Math.max(600, Math.floor(W * 0.9));
        if (ringUi.height <= 1) ringUi.height = Math.max(280, Math.floor(H * 0.32));
        if (ringRoot.position.equals(new Vec3(0,0,0))) {
            ringRoot.setPosition(new Vec3(0, H * 0.06, 0));
        }
        // 安装组件以便可视化
        if (!ringRoot.getComponent(CircleRingSelector)) ringRoot.addComponent(CircleRingSelector);
    }

    /** 编辑器：把 content 的子节点迁移到 RingRoot 并隐藏 ScrollView（保存后即固化到 prefab） */
    private editorConvertChildrenToRingRoot() {
        const contentNode = this.content;
        const viewNode = contentNode?.parent;
        const scrollNode = viewNode?.parent;

        // 创建/获取 RingRoot
        let ringRoot = this.node.getChildByName('RingRoot');
        if (!ringRoot) {
            ringRoot = new Node('RingRoot');
            this.node.addChild(ringRoot);
            ringRoot.addComponent(UITransform);
        }
        this._ringRoot = ringRoot;
        const ringUi = ringRoot.getComponent(UITransform);
        if (ringUi.width <= 0) ringUi.width = this.node.getComponent(UITransform)?.width || 720;
        if (ringUi.height <= 0) ringUi.height = Math.min((this.node.getComponent(UITransform)?.height || 1280) * 0.42, 520);

        // 优先在整个 setting 子树中，寻找名字为 head数字 的节点（head1、head2…），避免只搬运一层
        const candidates: Node[] = [];
        const stack: Node[] = [this.node];
        while (stack.length) {
            const cur = stack.pop()!;
            if (cur !== ringRoot) {
                const nm = cur.name || '';
                if (/^head\d+$/i.test(nm)) candidates.push(cur);
            }
            for (const ch of cur.children) stack.push(ch);
        }

        // 如未找到，则退化为把 content 的直接子节点整体迁移
        if (candidates.length === 0 && contentNode && isValid(contentNode)) {
            candidates.push(...contentNode.children.slice());
        }

        // 执行迁移（去重）
        const moved = new Set<Node>();
        for (const n of candidates) {
            if (!isValid(n) || moved.has(n)) continue;
            if (n.parent === ringRoot) continue;
            try { n.parent = ringRoot; moved.add(n); } catch {}
        }

        // 隐藏原 ScrollView/内容
        if (scrollNode) scrollNode.active = false;
        if (viewNode) viewNode.active = false;
        if (contentNode) contentNode.active = false;

        // 标记以后优先使用编辑器的变换
        this.ringUseEditorTransform = true;
        this.useRingSelector = true;

        // 安装圆环组件，便于在编辑器里预览
        let ring = ringRoot.getComponent(CircleRingSelector);
        if (!ring) ring = ringRoot.addComponent(CircleRingSelector);
        ring.radius = Math.max(120, this.ringRadius);
        ring.focusScale = Math.max(0.5, this.carouselFocusScale);
        ring.sideScale = Math.max(0.2, this.carouselSideScale);
        ring.rotateDuration = Math.max(0.1, this.carouselSnapDuration);
        ring.topAngleDeg = 90;

        // 立即重排一次用于可视化
        ring.relayout();
        console.warn('[Setting] 已将头像迁移到 RingRoot，ScrollView 已隐藏。保存后即固化到预制体。');
    }

    /**
     * 将设置页改造为：顶部大头像卡片 + 中部横向轮播 + 底部音乐/音效区
     * 不修改节点命名与核心逻辑，仅做运行时重排和尺寸设置。
     */
    private applyAutoLayout() {
        if (!isValid(this.node)) return;

        const rootUi = this.node.getComponent(UITransform);
        if (!rootUi) return;
        const H = rootUi.height;
        const isNarrow = H <= 1280; // 窄屏阈值
        const topPad = 0.05 * H;
        const botPad = 0.05 * H;
        const profileH = (isNarrow ? 0.30 : 0.36) * H;
        const carouselH = (isNarrow ? 0.44 : 0.40) * H;
        const controlsH = 0.14 * H;
        const W = rootUi.width;

        // 1) 顶部 Profile 大卡片容器，重挂 head + lbName
        const lbNameNode = this.lbName;
        const headNode = this.head;
        if (lbNameNode && headNode) {
            const settingRoot = this.node;

            let card = settingRoot.getChildByName('ProfileCardV2');
            if (!card) {
                card = new Node('ProfileCardV2');
                settingRoot.addChild(card);
                card.addComponent(UITransform);
            }
            const cardUi = card.getComponent(UITransform);
            cardUi.width = W;
            cardUi.height = profileH;
            const yTopCenter = (H / 2) - topPad - (profileH / 2);
            const cardWidget = card.getComponent(Widget);
            if (cardWidget) {
                cardWidget.isAlignTop = false;
                cardWidget.isAlignBottom = false;
                cardWidget.isAlignHorizontalCenter = true;
                cardWidget.isAlignVerticalCenter = false;
                cardWidget.horizontalCenter = 0;
                cardWidget.updateAlignment();
            }
            card.setPosition(new Vec3(0, yTopCenter, 0));

            // 将 head/lbName 移入卡片，并摆放到合理位置
            headNode.parent = card;
            lbNameNode.parent = card;

            const headUi = headNode.getComponent(UITransform);
            const nameUi = lbNameNode.getComponent(UITransform);
            if (headUi) {
                const targetSide = profileH * 0.6;
                const sx = targetSide / Math.max(1, headUi.width);
                const sy = targetSide / Math.max(1, headUi.height);
                headNode.setScale(sx, sy, 1);
            }
            const headY = profileH * 0.12;
            headNode.setPosition(new Vec3(0, headY, 0));
            lbNameNode.setPosition(new Vec3(0, -profileH * 0.22, 0));
        }

        // 2) 中部横向轮播：基于现有 scrollview/view/content
        const contentNode = this.content; // PathMap.setting.content
        if (contentNode && isValid(contentNode)) {
            const viewNode = contentNode.parent;
            const scrollNode = viewNode?.parent;
            const viewUi = viewNode?.getComponent(UITransform);
            const scrollUi = scrollNode?.getComponent(UITransform);

            if (scrollNode && viewNode && viewUi && scrollUi) {
                // ScrollView 切换为横向
                const sv = scrollNode.getComponent(ScrollView);
                if (sv) {
                    sv.horizontal = true;
                    sv.vertical = false;
                }

                // 设置区域尺寸和位置
                const viewWidth = Math.floor(W * 0.9);
                viewUi.height = carouselH;
                scrollUi.height = carouselH;
                viewUi.width = viewWidth;
                scrollUi.width = viewWidth;

                const svWidget = scrollNode.getComponent(Widget);
                if (svWidget) {
                    svWidget.isAlignTop = false;
                    svWidget.isAlignBottom = false;
                    svWidget.isAlignLeft = false;
                    svWidget.isAlignRight = false;
                    svWidget.isAlignHorizontalCenter = true;
                    svWidget.isAlignVerticalCenter = false;
                    svWidget.horizontalCenter = 0;
                    svWidget.updateAlignment();
                }

                const yCarouselCenter = (H / 2) - topPad - (profileH) - (carouselH / 2);
                scrollNode.setPosition(new Vec3(0, yCarouselCenter, 0));

                // 内容区使用水平 Layout，自动计算 content 宽度
                let layout = contentNode.getComponent(Layout);
                if (!layout) layout = contentNode.addComponent(Layout);
                layout.type = Layout.Type.HORIZONTAL;
                layout.resizeMode = Layout.ResizeMode.CONTAINER;
                layout.spacingX = Math.max(12, Math.floor(scrollUi.width * 0.04));
                layout.paddingLeft = layout.paddingRight = Math.floor(scrollUi.width * 0.06);
                layout.paddingTop = layout.paddingBottom = Math.floor(carouselH * 0.12);
                layout.updateLayout();

                // 子项垂直居中并统一缩放
                const targetSide = Math.min(carouselH * 0.6, 220);
                contentNode.children.forEach((child) => {
                    const ui = child.getComponent(UITransform);
                    if (ui) {
                        ui.anchorX = 0.5; ui.anchorY = 0.5;
                        const sx = targetSide / Math.max(1, ui.width);
                        const sy = targetSide / Math.max(1, ui.height);
                        child.setScale(sx, sy, 1);
                    }
                    child.setPosition(new Vec3(child.position.x, 0, 0));
                });
            }
        }

        // 3) 底部音乐/音效区域：沿用现有 bg 容器（head 的父节点）定位到底部
        const bgNode = this.head?.parent;
        if (bgNode && isValid(bgNode)) {
            const bgUi = bgNode.getComponent(UITransform) || bgNode.addComponent(UITransform);
            bgUi.height = controlsH; // 仅作为容器高度参考，不强制拉伸子结点
            const widget = bgNode.getComponent(Widget);
            if (widget) {
                widget.isAlignTop = false;
                widget.isAlignBottom = false;
                widget.isAlignLeft = false;
                widget.isAlignRight = false;
                widget.isAlignHorizontalCenter = true;
                widget.isAlignVerticalCenter = false;
                widget.horizontalCenter = 0;
                widget.updateAlignment();
            }
            const yBottomCenter = -(H / 2) + botPad + (controlsH / 2);
            bgNode.setPosition(new Vec3(0, yBottomCenter, 0));

            // 隐藏遗留预览底图（如 headRect1 等）
            const maybeRects = ['headRect', 'headRect1', 'headRect2'];
            bgNode.children.forEach((c) => {
                if (maybeRects.some(k => c.name.indexOf(k) !== -1)) {
                    c.active = false;
                }
            });
        }

        // 更新一次头像与昵称，确保位置变动后视觉正确
        this.updateHead();
        this.updateUserDisplayName();
    }

    updateHeadInfo(name: string) {
        if (!this.head) return;
        const container = (this.useRingSelector && this._ringRoot) ? this._ringRoot : this.content;
        container.children.forEach(item => {
            const s = getChild(item, 'selectOn');
            if (s) s.active = item.name == name;
        });
    }

    onReplayGame() {
        App.audio.play('ui_touch_feedback');
        
        // 检查体力是否足够
        if (!App.heartManager.hasEnoughHeart(1)) {
            // 体力不足，显示广告获取体力
            this.showReplayHeartInsufficientDialog();
            return;
        }
        
        // 体力足够，消耗体力并重新开始
        this.restartGame();
    }

    /** 重新开始体力不足直接看广告 */
    async showReplayHeartInsufficientDialog() {
        console.log("重新开始体力不足，直接跳转观看广告");
        
        // 直接观看广告
        try {
            const { Advertise } = await import('../../wx/advertise');
            Advertise.showVideoAdsForHeart(
                () => {
                    // 广告播放成功，获得体力，直接重新开始
                    console.log("广告播放完成，获得体力，重新开始游戏");
                    App.view.showMsgTips("获得1点体力！");
                    // 延迟一下再重新开始游戏
                    setTimeout(() => {
                        this.restartGame();
                    }, 1000);
                },
                () => {
                    // 广告播放失败或用户取消
                    console.log("广告播放失败或用户取消");
                    App.view.showMsgTips("未获得体力，无法重新开始");
                }
            );
        } catch (e) {
            console.warn('lazy load advertise failed:', e);
        }
    }

    /** 重新开始游戏的逻辑 */
    private restartGame() {
        // 再次检查体力并消耗
        if (!App.heartManager.consumeHeart(1)) {
            App.view.showMsgTips("体力不足！");
            return;
        }
        
        // 通知UI更新体力显示
        App.event.emit(EventName.Game.HeartUpdate);
        
        this.handleClosePanel();
        App.event.emit('Replay');
    }

    onReturnHome() {
        App.audio.play('ui_touch_feedback');
        this.handleClosePanel();
        App.backHome();
    }
    
    // 兼容旧的按钮绑定系统
    onClick_btnSound() { this.onToggleSound(); }
    onClick_btnMusic() { this.onToggleMusic(); }
    onClick_replayBtn() { this.onReplayGame(); }
    onClick_homeBtn() { this.onReturnHome(); }
    onClick_closeBtn() { 
        // 通过视图管理器正确关闭，确保从allView Map中删除
        // 检查是游戏内设置还是普通设置页面
        let viewName = ViewName.Single.eSettingView;
        if (App.view.getViewByName(ViewName.Single.esettingGameView)) {
            viewName = ViewName.Single.esettingGameView;
        }
        App.view.closeView(viewName); 
    }

    // 可选：若在预制体里放置了左右箭头按钮，将其命名为 prevBtn/nextBtn 即可自动绑定
    onClick_prevBtn() {
        const ring = this._ringRoot?.getComponent(CircleRingSelector);
        ring?.selectPrev();
    }
    onClick_nextBtn() {
        const ring = this._ringRoot?.getComponent(CircleRingSelector);
        ring?.selectNext();
    }
}
