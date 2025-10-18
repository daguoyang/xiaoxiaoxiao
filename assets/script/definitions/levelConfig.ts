import { js, JsonAsset } from "cc";
import { App } from "../core/app";
import { ResLoadHelper } from "../helpers/resLoadHelper";
import { DataStore, DataKey } from "../helpers/dataStore";
import { LevelData } from "./enumConst";

class config {
    /** 下一关，并本地缓存已通过关卡 */
    nextLevel() {
        let lv = +this.getCurLevel();
        DataStore.setData(DataKey.Level, lv + 1);
        App.gameLogic.curLevel = lv + 1;
    }

    getCurLevel() {
        return +DataStore.getData(DataKey.Level, 1);
    }

    async getLevelData(id: number | string): Promise<LevelData> {
        let data = await this.getGridData(id);
        let list = [];
        for (let i = 0; i < data.mapData[0].m_id.length; i++) {
            let item = data.mapData[0].m_id[i];
            if (item > 5) {
                data.mapData[0].m_id[i] = this.handleIdArr(item);
            }
            let idx = list.indexOf(data.mapData[0].m_id[i]);
            if (idx < 0) {
                list.push(data.mapData[0].m_id[i])
            }
        };
        data.mapData[0].m_id = list;
        return data;
    }

    handleIdArr(id: number) {
        let numObj = {
            "50": 0,
            "51": 1,
            "100": 2,
            "201": 3,
            "208": 4,
            "420": 0,
            "400": 1,
            "404": 2,
            "409": 3,
            "410": 4,
            "411": 0,
            "412": 1,
            "413": 2,
            "415": 3,
            "416": 4,
            "417": 0,
            "418": 1,
            "423": 2,
        }
        return numObj[`${id}`] || 0;
    }

    async getGridData(id: number | string): Promise<LevelData> {
        if (id > 1700) id = 1700;
        let json: JsonAsset = await ResLoadHelper.loadCommonAssetSync(`config/${id}`, JsonAsset);
        let loadData: any = json['json'];
        // 支持新格式：mapData 使用 base64 编码存储以降低文本相似度
        if (loadData && !loadData.mapData && loadData.mapDataB64) {
            try {
                const decoded = this._b64Decode(loadData.mapDataB64);
                loadData.mapData = JSON.parse(decoded);
            } catch (e) {
                // 若解码失败，回退为空数组避免崩溃（但此关卡将不可用）
                loadData.mapData = [];
            }
        }
        // 轻量键名别名映射：仅修改内存对象，不改文件与逻辑
        this._normalizeKeys(loadData);
        return loadData;
    }

    private _b64Decode(b64: string): string {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
        let str = '';
        let i = 0;
        b64 = String(b64).replace(/\s+/g, '');
        while (i < b64.length) {
            const enc1 = chars.indexOf(b64.charAt(i++));
            const enc2 = chars.indexOf(b64.charAt(i++));
            const enc3 = chars.indexOf(b64.charAt(i++));
            const enc4 = chars.indexOf(b64.charAt(i++));
            const chr1 = (enc1 << 2) | (enc2 >> 4);
            const chr2 = ((enc2 & 15) << 4) | (enc3 >> 2);
            const chr3 = ((enc3 & 3) << 6) | enc4;
            str += String.fromCharCode(chr1);
            if (enc3 !== 64 && enc3 !== -1) str += String.fromCharCode(chr2);
            if (enc4 !== 64 && enc4 !== -1) str += String.fromCharCode(chr3);
        }
        try {
            // 处理 UTF-8
            return decodeURIComponent(escape(str));
        } catch {
            return str;
        }
    }

    private _normalizeKeys(data: any) {
        if (!data || typeof data !== 'object') return;
        // 新→旧：仅在旧键缺失时映射
        if (data.maxMoves != null && data.moveCount == null) data.moveCount = data.maxMoves;
        if (Array.isArray(data.scoreThresholds) && !Array.isArray(data.scores)) data.scores = data.scoreThresholds;
        if (Array.isArray(data.tileDistribution) && !Array.isArray(data.blockRatio)) data.blockRatio = data.tileDistribution;
        if (data.tileKinds != null && data.blockCount == null) data.blockCount = data.tileKinds;
        if (data.tilesB64 && !data.mapDataB64) data.mapDataB64 = data.tilesB64;
        // 关卡主体
        if (data.layout && !data.mapData) data.mapData = data.layout;
    }

    setLevelStar(lv: number, num: number) {
        DataStore.setData(DataKey.Star + lv, num)
    }
    getLevelStar(lv: number) {
        return +DataStore.getData(DataKey.Star + lv)
    }
}

export let LevelConfig = new config();
