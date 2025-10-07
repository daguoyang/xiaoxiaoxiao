/**
 * 服务端点注册表
 * 定义所有网络请求的路由端点
 */
export const EndpointRegistry = {
    /** 用户登录端点 */
    LOGIN: "1001",
    /** 获取用户列表 */
    USER_LIST: "1002",
    /** 数据同步 */
    SYNC_DATA: "1003",
} as const;

export type EndpointKey = keyof typeof EndpointRegistry;