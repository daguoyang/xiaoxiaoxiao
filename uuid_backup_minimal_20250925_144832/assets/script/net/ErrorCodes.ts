/**
 * 网络错误代码定义
 */
export enum NetworkError {
    /** 连接超时 */
    TIMEOUT = 1001,
    /** 服务器拒绝 */
    REFUSED = 1002,
    /** 认证失败 */
    AUTH_FAILED = 1003,
    /** 数据格式错误 */
    INVALID_FORMAT = 1004,
    /** 未知错误 */
    UNKNOWN = 9999,
}

/**
 * 错误消息映射表
 */
export const ErrorMessages = {
    [NetworkError.TIMEOUT]: '连接超时，请检查网络',
    [NetworkError.REFUSED]: '服务器拒绝连接',
    [NetworkError.AUTH_FAILED]: '身份验证失败',
    [NetworkError.INVALID_FORMAT]: '数据格式错误',
    [NetworkError.UNKNOWN]: '未知错误',
} as const;

/**
 * 获取错误描述
 * @param code 错误代码
 * @returns 错误描述文本
 */
export function getErrorDescription(code: NetworkError): string {
    return ErrorMessages[code] || ErrorMessages[NetworkError.UNKNOWN];
}