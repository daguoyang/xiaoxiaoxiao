/**
 * 服务器响应消息格式
 */
export interface ServerResponse {
    code?: number;
    msg?: any;
    err?: any;
}

/**
 * 消息头信息结构
 */
export interface MessageHeader {
    /** 客户端唯一标识 */
    id: number;
    /** 服务类型标识 */
    serverType: number;
    /** 路由端点 */
    endpoint: string;
}

/**
 * 游戏元素坐标
 */
export interface TilePosition {
    col: number;  // 列索引
    row: number;  // 行索引
}

/**
 * 用户游戏数据
 */
export interface PlayerGameData {
    coins: number;        // 金币数量
    currentLevel: number; // 当前关卡
    signDays: number;     // 累计签到天数
    todaySign: number;    // 今日签到标记
    bombCount: number;    // 炸弹道具
    timeExtend: number;   // 时间延长道具
    refreshCount: number; // 刷新道具
    hintCount: number;    // 提示道具
}

/**
 * 登录会话数据
 */
export interface SessionData {
    playerId?: number;
    gender?: number;
    currentLevel: number;
    coins?: number;
    avatar: string;
    nickname: string;
    timestamp?: string;
}