
import { instantiate, Prefab, Node, director, Label, isValid, UITransform, Vec3 } from "cc";
import { BaseViewCmpt } from "../base/baseViewCmpt";
import { PrefabPool } from "../base/prefabPool";
import { WindowOpenType, WindowType } from "../definitions/enumConst";
import { ViewName } from "../definitions/viewNameConst";
import { NotificationWidget } from "../game/ui/tipsViewCmpt";
import { PrintError, PrintLog } from "../helpers/logHelper";
import { ResLoadHelper } from "../helpers/resLoadHelper";
import { App } from "./app";
import { SingletonClass } from "./singletonClass";

interface IModalData {
    cmpt: BaseViewCmpt,
    data: any,
}

interface IPanelQueueData {
    name: string,
    data: any,
}

const MSG_ZINDEX = 100;
const NETWORK_ZINDEX = MSG_ZINDEX * 10;

export class PanelManager extends SingletonClass<PanelManager> {
    private sceneNode: Node;
    private _panels: Map<string, BaseViewCmpt> = new Map();
    private _modalQueue: IModalData[] = [];
    private _currentModal: BaseViewCmpt;
    private isDisplayingModal = false;

    private _isPanelOpening = false;
    private _panelQueue: IPanelQueueData[] = [];

    private msgPool: PrefabPool;
    private msgCmptArr: NotificationWidget[] = [];

    private isShowMask: boolean;
    private netMaskTips: Node;

    private foreverNodeArr: string[] = [
        ViewName.Single.eMarquee,
    ];

    constructor() {
        super();
        this.msgPool = new PrefabPool();
        this.msgPool.initPool(`${ViewName.Multiple.eMsg}`, 10);
    }

    protected onInit(canvas: Node): void {
        this.sceneNode = canvas;
        this.ensureUILayers();
        PrintLog("✅ PanelManager initialized");
    }

    private ensureUILayers(): void {
        const requiredLayers = ['map', 'view', 'tips', 'marquee', 'toast', 'network'];

        requiredLayers.forEach(layerName => {
            let layer = this.sceneNode.getChildByName(layerName);
            if (!layer) {
                layer = new Node(layerName);
                layer.addComponent(UITransform);
                this.sceneNode.addChild(layer);
                PrintLog(`🔧 Created missing UI layer: ${layerName}`);
            }
        });

        PrintLog(`✅ UI layers checked and ready.`);
    }

    async showPanel(panelName: string, ...args) {
        if (this._isPanelOpening) {
            this._panelQueue.push({ name: panelName, data: args });
            return;
        }

        let panelComponent: BaseViewCmpt;
        if (!this.getPanel(panelName)) {
            this._isPanelOpening = true;
            let prefabView = await ResLoadHelper.loadPrefabSync(`${panelName}`);
            if (!prefabView) {
                prefabView = await ResLoadHelper.loadCommonAssetSync(`${panelName}`, Prefab);
                if (!prefabView) {
                    PrintError(`PanelManager showPanel could not find prefab = ${panelName}`);
                    this._isPanelOpening = false;
                    this._showNextInQueue();
                    return;
                }
            }
            let viewNode: Node = instantiate(prefabView);
            panelComponent = viewNode.getComponent(BaseViewCmpt);
        } else {
            panelComponent = this.getPanel(panelName);
        }

        if (!panelComponent) {
            PrintError(`PanelManager showPanel could not find component = ${panelName}`);
            return;
        }

        if (panelComponent.viewOpenType == WindowOpenType.eSingle) {
            if (!this.getPanel(panelName)) {
                let root = this._getLayer(panelComponent.viewType)
                root.addChild(panelComponent.node);
                panelComponent.node["viewName"] = panelName;
                this._panels.set(panelName, panelComponent);
            } else {
                PrintLog('showPanel on a repeated panel!');
            }
            panelComponent.loadExtraData(...args);
        } else {
            panelComponent.node["viewName"] = panelName;
            this.queueModal(panelComponent, ...args);
        }
        PrintLog(`showPanel = ${panelName}`);

        this._isPanelOpening = false;
        this._showNextInQueue();
        return panelComponent.node;
    }

    async loadScene(sceneName: string, callback?: Function) {
        if (sceneName == director.getScene().name) {
            PrintError("loadScene called for the same scene");
            return;
        }
        await new Promise(r => { director.preloadScene(sceneName, r) });

        for (const [key] of this._panels) {
            this.hidePanel(key);
        }
        this._panels.clear();
        this.netMaskTips && this.netMaskTips.removeFromParent();
        this.netMaskTips = null;

        director.loadScene(sceneName);
    }

    async showMsgTips(text: string) {
        let msgNode = await this.msgPool.getNode();
        msgNode.setPosition(new Vec3());
        this.sceneNode.getChildByName('toast').addChild(msgNode);
        let msgCmpt = msgNode.getComponent(NotificationWidget);
        msgCmpt.setTips(text);
        msgCmpt.setCloseFunc(() => {
            this.msgCmptArr.shift();
            this.msgPool.putNode(msgNode);
        })

        for (let i = 0; i < this.msgCmptArr.length; i++) {
            const cmpt = this.msgCmptArr[i];
            cmpt.upMove();
        }
        this.msgCmptArr.push(msgCmpt);
    }

    hidePanel(panelName: string) {
        let panelComponent = this.getPanel(panelName);
        if (!panelComponent) {
            PrintLog(`hidePanel not found = ${panelName}`)
            return;
        }
        PrintLog(`hidePanel = ${panelName}`);
        this.removePanel(panelName);
        panelComponent.onClose();
    }

    hideTopPanel() {
        let count = 0;
        for (const [key, cmpt] of this._panels) {
            count += 1;
            if (count == this._panels.size) {
                this.hidePanel(key);
            }
        }
    }

    private isPermanentNode(panelName: string): boolean {
        return this.foreverNodeArr.includes(panelName);
    }

    hideAllPanels() {
        this._panels.forEach(cmpt => {
            let vName = cmpt.node["viewName"];
            if (!this.isPermanentNode(vName)) {
                this.hidePanel(vName);
            }
        })
        this._modalQueue.length = 0;
        this._modalQueue = [];
    }

    getTopPanelName() {
        let viewCount = 0;
        for (const [key, cmpt] of this._panels) {
            viewCount += 1;
            if (viewCount == this._panels.size) {
                return key;
            }
        }
        return null;
    }

    isPanelVisible(name: string) {
        for (const [key, cmpt] of this._panels) {
            let vName = cmpt.node["viewName"];
            if (vName == name) {
                return true;
            }
        }
        return false;
    }

    getPanels() {
        return this._panels.keys;
    }

    getPanel(panelName: string) {
        if (this._currentModal && isValid(this._currentModal.node)) {
            if (panelName == this._currentModal.node["viewName"]) {
                return this._currentModal;
            }
        }

        if (this._panels.has(panelName)) {
            return this._panels.get(panelName);
        }
        return null;
    }

    protected removePanel(panelName: string) {
        let view = this.getPanel(panelName);
        view && this._panels.delete(panelName);
    }

    protected _showNextInQueue() {
        if (!this._panelQueue || !this._panelQueue.length) {
            return;
        }
        let waitView = this._panelQueue.shift();
        this.showPanel(waitView.name, ...waitView.data);
    }

    protected _getLayer(viewType: WindowType) {
        if (!this.sceneNode) {
            return director.getScene().getChildByName('Canvas') || director.getScene();;
        }

        let root: Node;
        switch (viewType) {
            case WindowType.eMap:
                root = this.sceneNode.getChildByName('map');
                break;
            case WindowType.eView:
                root = this.sceneNode.getChildByName('view');
                break;
            case WindowType.eTips:
                root = this.sceneNode.getChildByName('tips');
                break;
            case WindowType.eMarquee:
                root = this.sceneNode.getChildByName('marquee');
                break;
            case WindowType.eToast:
                root = this.sceneNode.getChildByName('toast');
                break;
            case WindowType.eNetwork:
                root = this.sceneNode.getChildByName('network');
                break;
        }

        if (!root) {
            root = director.getScene().getChildByName('Canvas') || director.getScene() || this.sceneNode;
            PrintLog(`⚠️ Using fallback root node: ${root?.name} (viewType: ${viewType})`);
        }

        return root;
    }

    addChildToTipsLayer(node: Node, pos) {
        let parent = this._getLayer(WindowType.eTips);
        let tempPos = new Vec3();
        console.log(tempPos);
        node.setPosition(tempPos);
        parent.addChild(node);
    }

    protected queueModal(panelComponent: BaseViewCmpt, ...args) {
        if (!this._modalQueue.length && !this.isDisplayingModal) {
            this._modalQueue.push({ cmpt: panelComponent, data: args });
            this.displayNextModal();
        } else {
            this._modalQueue.push({ cmpt: panelComponent, data: args });
            this._modalQueue.sort((a, b) => { return a.cmpt.viewType - b.cmpt.viewType });
        }
    }

    protected async displayNextModal() {
        if (!this._modalQueue.length) {
            this.isDisplayingModal = false;
            return;
        }
        this.isDisplayingModal = true;
        let modalData = this._modalQueue.shift();
        this._currentModal = modalData.cmpt;
        let root = this._getLayer(modalData.cmpt.viewType);
        root.addChild(modalData.cmpt.node);
        modalData.cmpt.loadExtraData(...modalData.data);
        await new Promise(r => { modalData.cmpt.setCloseFunc(r) });
        this.displayNextModal();
    }

    showMarquee(info: any) {
        let hrView = this.getPanel(ViewName.Single.eMarquee)
        if (!hrView) {
            this.showPanel(ViewName.Single.eMarquee, info);
            return;
        }
        if (info) {
            hrView.getComponent(BaseViewCmpt).loadExtraData(info);
        }
    }

    async getCommonGoodsItem(data: any): Promise<Node> {
        let prefabItem = await ResLoadHelper.loadCommonAssetSync("common/goodsItem", Prefab);
        if (prefabItem) {
            return instantiate(prefabItem);
        }
    }
}