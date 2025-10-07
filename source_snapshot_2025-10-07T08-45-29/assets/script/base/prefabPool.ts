import { ResLoadHelper } from "../helpers/resLoadHelper";

import { _decorator, Component, Node, NodePool, Prefab, instantiate, } from 'cc';
const { ccclass, property } = _decorator;
/**
 * 预制体对象池
 */
@ccclass
export class PooledPrefabManager {
    protected component: { prototype: Component } | string;

    private capacity: number = 10;
    private pool: NodePool;
    private resourcePath: string;
    private prefabAsset: Prefab;
    private assetName: string;
    private initialized: boolean = false;

    async initPool(path: string, size?: number, comp?: { prototype: Component } | string) {
        this.clean();

        this.resourcePath = path;
        const asset = await ResLoadHelper.loadPrefabSync(path);
        if (!asset) return;

        asset.addRef();
        this.prefabAsset = asset;
        this.assetName = asset.name;
        if (comp) this.component = comp;
        this.initPoolSize(size);
        this.initialized = true;
    }

    private initPoolSize(size?: number) {
        if (size > 0) this.capacity = size;

        this.pool = this.component ? new NodePool(this.component as string) : new NodePool();

        for (let i = 0; i < this.capacity; i++) {
            this.pool.put(this.buildNode());
        }
    }

    async getNode(...params) {
        if (!this.initialized) {
            await ResLoadHelper.loadPrefabSync(this.resourcePath);
        }
        return this.syncGetNode();
    }

    syncGetNode(...params) {
        if (this.pool.size() <= 0) {
            this.putNode(this.buildNode());
        }

        return this.pool.size() > 0 ? this.pool.get(...params) : null;
    }

    putNode(elem: Node) {
        this.pool.put(elem);
    }

    poolSize() {
        return this.pool.size();
    }

    clean() {
        if (this.pool) this.pool.clear();
        if (this.prefabAsset) {
            this.prefabAsset.decRef();
            this.prefabAsset = null;
        }
    }

    private buildNode(): Node {
        return instantiate(this.prefabAsset);
    }

    getNodeName(): string {
        return this.assetName;
    }
}

export { PooledPrefabManager as PrefabPool };