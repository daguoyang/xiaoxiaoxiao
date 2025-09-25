import { MessageHeader, ServerResponse } from "./NetworkTypes";

/**
 * 网络数据包编解码器
 * 处理二进制数据的序列化和反序列化
 */
export class PacketCodec {
    /**
     * 提取消息头信息
     * @param view DataView对象
     * @returns 消息头对象
     */
    static extractHeader(view: DataView): MessageHeader {
        const id = view.getInt32(0, true);
        const serverType = view.getInt16(4, true);
        const endpointLength = view.getInt16(6, true);

        let endpoint = "";
        for (let i = 0; i < endpointLength; i++) {
            endpoint += String.fromCharCode(view.getInt8(8 + i));
        }

        return {
            id,
            serverType,
            endpoint
        };
    }

    /**
     * 解码消息体
     * @param view DataView对象
     * @param totalLength 总长度
     * @returns 解码后的消息对象
     */
    static decode(view: DataView, totalLength: number): ServerResponse {
        const headerSize = 8 + view.getInt16(6, true);
        const bodyLength = totalLength - headerSize;

        if (bodyLength <= 0) {
            return {};
        }

        let bodyString = "";
        for (let i = 0; i < bodyLength; i++) {
            bodyString += String.fromCharCode(view.getInt8(headerSize + i));
        }

        try {
            return JSON.parse(bodyString);
        } catch (error) {
            console.error('[PacketCodec] Decode error:', error);
            return {};
        }
    }

    /**
     * 编码消息
     * @param clientId 客户端ID
     * @param serviceType 服务类型
     * @param endpoint 端点编号
     * @param payload 消息体
     * @returns ArrayBuffer
     */
    static encode(
        clientId: number,
        serviceType: number,
        endpoint: number,
        payload: any
    ): ArrayBuffer {
        const endpointStr = endpoint.toString();
        const bodyStr = JSON.stringify(payload);

        const headerSize = 8 + endpointStr.length;
        const totalSize = headerSize + bodyStr.length;

        const buffer = new ArrayBuffer(totalSize);
        const view = new DataView(buffer);

        // 写入消息头
        view.setInt32(0, clientId, true);
        view.setInt16(4, serviceType, true);
        view.setInt16(6, endpointStr.length, true);

        for (let i = 0; i < endpointStr.length; i++) {
            view.setInt8(8 + i, endpointStr.charCodeAt(i));
        }

        // 写入消息体
        for (let i = 0; i < bodyStr.length; i++) {
            view.setInt8(headerSize + i, bodyStr.charCodeAt(i));
        }

        return buffer;
    }
}