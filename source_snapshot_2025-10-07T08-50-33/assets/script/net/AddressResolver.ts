/**
 * 服务器地址类型枚举
 */
export enum AddressType {
    LOCAL = 0,
    REMOTE = 1,
}

/**
 * 解析服务器地址
 * @param type 地址类型
 * @returns 完整的WebSocket地址
 */
export function resolveServerAddress(type: AddressType): string {
    const addressMap = {
        [AddressType.LOCAL]: 'ws://127.0.0.1:8080',
        [AddressType.REMOTE]: 'wss://game-server.example.com',
    };

    return addressMap[type] || addressMap[AddressType.REMOTE];
}

/**
 * 根据环境自动选择地址
 */
export function getAutoAddress(): string {
    if (typeof wx !== 'undefined') {
        return resolveServerAddress(AddressType.REMOTE);
    }
    return resolveServerAddress(AddressType.LOCAL);
}