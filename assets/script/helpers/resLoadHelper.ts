import { Asset, assetManager, AssetManager, AudioClip, error, ImageAsset, Prefab, resources, SpriteFrame, Texture2D, JsonAsset } from "cc";
import { PrintError, PrintLog } from "./logHelper";

/**
 * 加载资源
 */
class ResLoadHelperCompat {
    private resBundle: AssetManager.Bundle = resources;
    setBundle(bundle?: AssetManager.Bundle) {
        this.resBundle = bundle || resources;
    }

    /** 预加载资源 */
    preloadAsset(url: string, type: typeof Asset) {
        this.resBundle.preload(url, type);
    }

    /** 预加载文件夹 */
    preloadDir(url: string, onProgress: (finish: number, total: number, item: AssetManager.RequestItem) => void, call: (items: AssetManager.RequestItem[]) => void) {
        this.resBundle.preloadDir(url, (finish: number, total: number, item: AssetManager.RequestItem) => {
            onProgress && onProgress(finish, total, item);
        }, (err: Error, items: AssetManager.RequestItem[]) => {
            if (err) {
                error(`preloadDir 加载asset失败, url:${url}, err: ${err}`);
                return null;
            }
            call && call(items);
        });
    }
    /** 预加载文件 */
    preloadPath(url: string[], onProgress: (finish: number, total: number, item: AssetManager.RequestItem) => void, call: (items: AssetManager.RequestItem[]) => void, faild: Function) {
        console.log('[ResLoad] preload list:', url);
        this.resBundle.preload(url, (finish: number, total: number, item: AssetManager.RequestItem) => {
            onProgress && onProgress(finish, total, item);
            if (total > 0 && finish % 5 === 0) {
                console.log('[ResLoad] progress', finish, '/', total, item?.uuid || item?.url || '');
            }
        }, (err: Error, items: AssetManager.RequestItem[]) => {
            if (err) {
                faild && faild(err);
                error(`preload 加载asset失败, url:${url}, err: ${err}`);
                return null;
            }
            console.log('[ResLoad] preload complete items:', items?.length || 0);
            call && call(items);
        });
    }

    /** 加载3D模型 */
    async loadModle(name: string) {
        return await this.loadCommonAssetSync(`data/${name}`, Prefab);
    }
    /** 加载棋子/碎块等 pieces 预制，统一从新目录加载（路径差异化，功能不变） */
    async loadPieces(name: string) {
        // 新路径：prefab/pieces_v2/<name>
        // 若未来回滚，可将 base 还原为 'pieces'
        return await this.loadCommonAssetSync(`pieces_v2/${name}`, Prefab);
    }

    // 加载通用资源
    async loadCommonAssetSync(url: string, type: typeof Asset) {
        return new Promise((resolve: (ret: any) => void) => {
            url = type == Prefab ? `prefab/${url}` : url;
            // 将关卡配置从 config/ 映射到 config_v2/（仅当为数字ID的关卡JSON）
            if (type === JsonAsset && url.startsWith('config/')) {
                const tail = url.slice('config/'.length);
                if (/^\d+$/.test(tail)) url = `config_v2/${tail}`;
            }
            // 通用纹理目录重定向
            if (typeof url === 'string' && url.startsWith('popbg/')) {
                url = url.replace(/^popbg\//, 'popbg_v2/');
            }
            const tryLoad = (p: string, onDone: (v: any)=>void) => {
                resources.load(p, type, (err, assets) => {
                    if (err) return onDone(null);
                    PrintLog(p);
                    onDone(assets);
                });
            };
            // SpriteFrame 支持 ui_v2 兼容路径
            if (type == SpriteFrame) {
                const orig = `${url}/spriteFrame`;
                const alt = orig.replace(/^ui\/Sprite\//, 'ui_v2/Sprite/');
                tryLoad(alt, (a) => {
                    if (a) return resolve(a);
                    tryLoad(orig, (b) => resolve(b));
                });
                return;
            }
            tryLoad(url, (a)=> resolve(a));
        });
    }

    /** 同步加载资源 */
    loadAssetSync(url: string, type: typeof Asset) {
        return new Promise((resolve: (ret: any) => void) => {
            this.resBundle.load(url, type, (err, assets) => {
                if (err) {
                    PrintError(`loadAssetSync 加载asset失败, url:${url}, err: ${err}`);
                    resolve(null);
                } else {
                    resolve(assets);
                }
            });
        });
    }

    /** 通过 UUID 加载资源（Creator 3.x） */
    loadUuidAssetSync(uuid: string, type: typeof Asset) {
        return new Promise((resolve: (ret: any) => void) => {
            try {
                assetManager.loadAny({ uuid, ext: '.asset' }, type, (err, asset) => {
                    if (err) {
                        PrintError(`loadUuidAssetSync 加载asset失败, uuid:${uuid}, err: ${err}`);
                        resolve(null);
                    } else {
                        resolve(asset);
                    }
                });
            } catch (e) {
                PrintError(`loadUuidAssetSync 异常, uuid:${uuid}, err:${e}`);
                resolve(null);
            }
        });
    }

    /**
     * 异步加载资源
     * 统一封装远程图片到 SpriteFrame 的转换逻辑，减少重复代码。
     */
    loadAssetAsync(url: string, type: typeof Asset, call: (res: Asset) => void, isRemote: boolean = false, isCommon = false) {
        const makeSpriteFromImage = (img: ImageAsset): SpriteFrame => {
            const spr = new SpriteFrame();
            const texture2d = new Texture2D();
            texture2d.image = img;
            spr.texture = texture2d;
            return spr;
        };
        const loadRemoteExt = (u: string, ext: '.png' | '.jpg', onOk: (img: ImageAsset) => void, onErr: (e: any) => void) => {
            assetManager.loadRemote(u, { ext }, (err, texture: ImageAsset) => {
                if (err) return onErr(err);
                onOk(texture);
            });
        };
        if (isRemote) {
            loadRemoteExt(url, '.png',
                (img) => { call && call(makeSpriteFromImage(img) as unknown as Asset); },
                (_errPng) => {
                    PrintError(`loadAssetAsync remote png 加载asset失败, url:${url}, err: ${_errPng}`);
                    loadRemoteExt(url, '.jpg',
                        (img) => { call && call(makeSpriteFromImage(img) as unknown as Asset); },
                        (errJpg) => {
                            PrintError(`loadAssetAsync remote jpg 加载asset失败, url:${url}, err: ${errJpg}`);
                            return null;
                        }
                    );
                }
            );
        }
        else {
            // let bundle = isCommon ? resources : this.resBundle;
            let bundle = this.resBundle;
            bundle.load(url, type, (err: Error, asset: Asset) => {
                if (err) {
                    PrintError(`loadAssetAsync 加载asset失败, url:${url}, err: ${err}`);
                    return null;
                }
                call && call(asset);
            });
        }
    }

    /** 同步加载prefab文件 */
    async loadPrefabSync(url: string): Promise<Prefab> {
        return this.loadAssetSync(`prefab/${url}`, Prefab);
    }

    /** 加载声音文件 */
    async loadAudioClipSync(soundFile: string): Promise<AudioClip> {
        return this.loadAssetSync(`sound/${soundFile}`, AudioClip);
    }

    /** 加载通用声音文件 */
    async loadCommonAudioClip(soundFile: string): Promise<AudioClip> {
        return this.loadCommonAssetSync(`sound/${soundFile}`, AudioClip);
    }

    /** 释放资源 */
    releaseAsset(url: string, type?: typeof Asset) {
        this.resBundle.release(url, type);
    }
}

export const ResLoadHelper = new ResLoadHelperCompat();
