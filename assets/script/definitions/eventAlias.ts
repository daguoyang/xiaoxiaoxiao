/**
 * 新事件名常量（别名）。
 * 对外模块尽量使用这些新名，EventBridge 内部会归一到旧名。
 */
export const EventAlias = {
    PointerBegin: 'PointerBegin',
    PointerDrag: 'PointerDrag',
    PointerEnd: 'PointerEnd',
    GoOn: 'GoOn',
    Replay: 'Replay',
    ReturnLobby: 'ReturnLobby',
} as const;

export type EventAliasKey = keyof typeof EventAlias;

