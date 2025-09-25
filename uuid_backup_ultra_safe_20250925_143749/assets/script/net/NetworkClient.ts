import { PacketCodec } from "./PacketCodec";
import { EndpointRegistry } from "./EndpointRegistry";
import { MessageHeader, ServerResponse } from "./NetworkTypes";
import { resolveServerAddress, AddressType } from "./AddressResolver";
import { sys } from "cc";
import { App } from "../core/app";
import { EventName } from "../definitions/eventName";

/**
 * WebSocket网络客户端
 * 处理与游戏服务器的通信
 */
export class WebSocketClient {
    private connection: WebSocket | null = null;
    private clientId: number = 0;
    private serviceType: number = 0;
    private connectionState: boolean = false;
    private isEstablishing: boolean = false;

    /**
     * 建立服务器连接
     * @param callback 连接成功回调
     */
    establish(callback?: () => void): void {
        return; // 当前版本禁用网络功能

        if (this.connectionState) {
            return;
        }

        let serverAddress = resolveServerAddress(AddressType.LOCAL);
        if (sys.platform === sys.Platform.WECHAT_GAME) {
            serverAddress = resolveServerAddress(AddressType.REMOTE);
        }
        serverAddress = resolveServerAddress(AddressType.REMOTE);
        console.log('[Network] Server address:', serverAddress);

        if (this.isEstablishing) return;
        this.isEstablishing = true;

        this.connection = new WebSocket(serverAddress);
        this.connection.binaryType = "arraybuffer";

        this.connection.onopen = () => {
            this.connectionState = true;
            this.isEstablishing = false;
            App.event.emit(EventName.Game.Connected);
            console.log('[Network] Connection established successfully');
            callback?.();
        };

        this.connection.onclose = () => {
            console.log('[Network] Connection closed');
            this.connectionState = false;
        };

        this.connection.onerror = () => {
            console.log('[Network] Connection error occurred')
        };

        this.connection.onmessage = (event) => {
            const rawData = event.data;
            const buffer = new Uint8Array(rawData).buffer;
            const dataView = new DataView(buffer);
            const header = PacketCodec.extractHeader(dataView);
            const payload = PacketCodec.decode(dataView, buffer.byteLength);

            console.log('[Network] <<<< Received:', header.endpoint, payload);
            this.dispatchMessage(header, payload);
        };
    }

    /**
     * 主动终止连接
     */
    terminate(): void {
        // this.connection?.close();
    }

    /**
     * 分发接收到的消息
     * @param header 消息头
     * @param payload 消息体
     */
    private dispatchMessage(header: MessageHeader, payload: ServerResponse): void {
        App.event.emit(header.endpoint, payload);
    }

    /**
     * 向服务器发送消息
     * @param payload 消息数据
     * @param endpoint 端点路由
     */
    transmit(payload: any, endpoint: string): void {
        console.log('[Network] >>>> Sending:', endpoint, payload);
        const packet = PacketCodec.encode(this.clientId, this.serviceType, Number(endpoint), payload);
        this.connection?.send(packet);
    }

    /**
     * 重新建立连接
     */
    public reestablish(callback?: () => void): void {
        this.establish(() => {
            const loginPayload = { name: App.user.rankData.name };
            NetworkService.transmit(loginPayload, EndpointRegistry.LOGIN);
        });
    }
}

export const NetworkService = new WebSocketClient();