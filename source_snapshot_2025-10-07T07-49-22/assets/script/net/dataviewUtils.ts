/**
 * 星光消除游戏 - 数据视图处理工具类
 * 负责游戏数据的二进制序列化、反序列化和数据解析
 */

import { PacketCodec } from "./PacketCodec";

/** 星光消除数据类型枚举 */
export enum StarlightDataType {
    GAME_STATE = 1,
    PLAYER_PROGRESS = 2,
    LEVEL_DATA = 3,
    SCORE_DATA = 4,
    ACHIEVEMENT_DATA = 5,
    SETTINGS_DATA = 6
}

/** 星光消除数据头部信息 */
export interface StarlightDataHeader {
    magic: number; // 星光消除魔数标识: 0x5354
    version: number;
    dataType: StarlightDataType;
    timestamp: number;
    checksum?: number;
}

/** 星光消除数据包 */
export interface StarlightDataPacket<T = any> {
    header: StarlightDataHeader;
    payload: T;
}

/**
 * 星光消除数据视图工具类
 * 提供专用的数据编解码和处理功能
 */
export default class StarlightDataViewUtils {
    /** 星光消除魔数 */
    private static readonly STARLIGHT_MAGIC = 0x5354; // 'ST' in hex

    /** 当前数据版本 */
    private static readonly CURRENT_VERSION = 1;

    /** 数据头部固定大小 */
    private static readonly HEADER_SIZE = 20;

    /**
     * 提取星光消除数据头部
     * @param view DataView对象
     * @returns 星光消除数据头部
     */
    static extractStarlightHeader(view: DataView): StarlightDataHeader | null {
        if (view.byteLength < this.HEADER_SIZE) {
            console.warn('星光消除: 数据包太小，无法解析头部');
            return null;
        }

        const magic = view.getUint16(0, true);
        if (magic !== this.STARLIGHT_MAGIC) {
            console.warn('星光消除: 魔数验证失败');
            return null;
        }

        return {
            magic,
            version: view.getUint16(2, true),
            dataType: view.getUint16(4, true) as StarlightDataType,
            timestamp: view.getUint32(6, true), // 使用32位时间戳
            checksum: view.getUint32(14, true)
        };
    }

    /**
     * 解码星光消除数据包
     * @param view DataView对象
     * @returns 解码后的数据包
     */
    static decodeStarlightPacket<T>(view: DataView): StarlightDataPacket<T> | null {
        const header = this.extractStarlightHeader(view);
        if (!header) {
            return null;
        }

        const payloadLength = view.byteLength - this.HEADER_SIZE;
        if (payloadLength <= 0) {
            return { header, payload: {} as T };
        }

        try {
            // 解码负载数据
            const payloadBytes = new Uint8Array(view.buffer, this.HEADER_SIZE, payloadLength);
            const payloadStr = new TextDecoder('utf-8').decode(payloadBytes);
            const payload = JSON.parse(payloadStr) as T;

            // 验证校验和
            if (header.checksum && !this._verifyChecksum(payloadStr, header.checksum)) {
                console.warn('星光消除: 数据校验和验证失败');
                return null;
            }

            return { header, payload };
        } catch (error) {
            console.error('星光消除数据解码失败:', error);
            return null;
        }
    }

    /**
     * 编码星光消除数据包
     * @param dataType 数据类型
     * @param payload 负载数据
     * @param includeChecksum 是否包含校验和
     * @returns ArrayBuffer
     */
    static encodeStarlightPacket<T>(
        dataType: StarlightDataType,
        payload: T,
        includeChecksum: boolean = true
    ): ArrayBuffer {
        const payloadStr = JSON.stringify(payload);
        const payloadBytes = new TextEncoder().encode(payloadStr);
        const totalSize = this.HEADER_SIZE + payloadBytes.length;

        const buffer = new ArrayBuffer(totalSize);
        const view = new DataView(buffer);

        // 写入头部
        view.setUint16(0, this.STARLIGHT_MAGIC, true); // magic
        view.setUint16(2, this.CURRENT_VERSION, true); // version
        view.setUint16(4, dataType, true); // dataType
        view.setUint32(6, Date.now(), true); // timestamp

        // 计算和设置校验和
        if (includeChecksum) {
            const checksum = this._calculateChecksum(payloadStr);
            view.setUint32(14, checksum, true);
        } else {
            view.setUint32(14, 0, true);
        }

        // 写入负载数据
        const payloadView = new Uint8Array(buffer, this.HEADER_SIZE);
        payloadView.set(payloadBytes);

        return buffer;
    }

    /**
     * 计算简单校验和
     * @param data 数据字符串
     * @returns 校验和值
     */
    private static _calculateChecksum(data: string): number {
        let checksum = 0;
        for (let i = 0; i < data.length; i++) {
            checksum = (checksum + data.charCodeAt(i)) % 0xFFFFFFFF;
        }
        return checksum;
    }

    /**
     * 验证校验和
     * @param data 数据字符串
     * @param expectedChecksum 期望的校验和
     * @returns 验证结果
     */
    private static _verifyChecksum(data: string, expectedChecksum: number): boolean {
        const actualChecksum = this._calculateChecksum(data);
        return actualChecksum === expectedChecksum;
    }

    /**
     * 序列化星光消除游戏状态
     * @param gameState 游戏状态对象
     * @returns 序列化后的ArrayBuffer
     */
    static serializeGameState(gameState: any): ArrayBuffer {
        return this.encodeStarlightPacket(StarlightDataType.GAME_STATE, gameState);
    }

    /**
     * 反序列化星光消除游戏状态
     * @param buffer 二进制数据
     * @returns 游戏状态对象
     */
    static deserializeGameState(buffer: ArrayBuffer): any | null {
        const view = new DataView(buffer);
        const packet = this.decodeStarlightPacket(view);
        return packet?.payload || null;
    }

    /**
     * 序列化玩家进度数据
     * @param progress 进度数据
     * @returns ArrayBuffer
     */
    static serializePlayerProgress(progress: any): ArrayBuffer {
        return this.encodeStarlightPacket(StarlightDataType.PLAYER_PROGRESS, progress);
    }

    /**
     * 反序列化玩家进度数据
     * @param buffer 二进制数据
     * @returns 进度数据对象
     */
    static deserializePlayerProgress(buffer: ArrayBuffer): any | null {
        const view = new DataView(buffer);
        const packet = this.decodeStarlightPacket(view);
        return packet?.payload || null;
    }

    /**
     * 创建星光消除专用数据视图
     * @param buffer ArrayBuffer
     * @returns 增强的DataView
     */
    static createStarlightDataView(buffer: ArrayBuffer): DataView & {
        isStarlight?: boolean,
        starlightVersion?: number
    } {
        const view = new DataView(buffer) as DataView & {
            isStarlight?: boolean,
            starlightVersion?: number
        };

        const header = this.extractStarlightHeader(view);
        if (header) {
            view.isStarlight = true;
            view.starlightVersion = header.version;
        }

        return view;
    }

    // 向后兼容接口（保持旧API兼容）
    static getHeadData = PacketCodec.extractHeader;
    static decoding = PacketCodec.decode;
    static encoding = PacketCodec.encode;
}

// 导出为默认类名，保持兼容性
export { StarlightDataViewUtils as DataViewUtils };