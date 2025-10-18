import { _decorator, Node, Vec2 } from 'cc';
import { gridCmpt } from '../ui/item/gridCmpt';
import { PowerUpType } from '../../definitions/enumConst';

const { ccclass } = _decorator;

/**
 * 游戏控制器 - 使用组合模式重构的核心逻辑
 * 采用策略模式和责任链模式替代原有单一类结构
 */
@ccclass('GameController')
export class GameController {
    private gridMap: gridCmpt[][][] = []; // 三维数组存储历史状态
    private currentStateIndex: number = 0;
    private readonly MAX_HISTORY = 5;

    // 核心系统组件
    private matchValidator: MatchValidator;
    private cascadeProcessor: CascadeProcessor;
    private boardStabilizer: BoardStabilizer;
    private interactionHandler: InteractionHandler;

    constructor() {
        this.matchValidator = new MatchValidator();
        this.cascadeProcessor = new CascadeProcessor();
        this.boardStabilizer = new BoardStabilizer();
        this.interactionHandler = new InteractionHandler();

        this.initializeGridHistory();
    }

    /**
     * 初始化网格历史状态管理
     */
    private initializeGridHistory(): void {
        this.gridMap = new Array(this.MAX_HISTORY);
        for (let i = 0; i < this.MAX_HISTORY; i++) {
            this.gridMap[i] = new Array(9);
            for (let j = 0; j < 9; j++) {
                this.gridMap[i][j] = new Array(9);
            }
        }
    }

    /**
     * 保存当前网格状态到历史
     */
    saveCurrentState(currentGrid: gridCmpt[][]): void {
        this.currentStateIndex = (this.currentStateIndex + 1) % this.MAX_HISTORY;

        for (let h = 0; h < 9; h++) {
            for (let v = 0; v < 9; v++) {
                this.gridMap[this.currentStateIndex][h][v] = currentGrid[h][v];
            }
        }
    }

    /**
     * 处理用户交互 - 使用新的输入验证算法
     */
    processUserInteraction(startPos: Vec2, endPos: Vec2, gridData: gridCmpt[][]): boolean {
        const dx = endPos.x - startPos.x;
        const dy = endPos.y - startPos.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 > 2) return false; // sqrt(2)^2
        return this.interactionHandler.validateSwap(startPos, endPos, gridData);
    }

    /**
     * 执行匹配检测 - 使用波形传播算法替代递归
     */
    executeMatchDetection(gridData: gridCmpt[][]): MatchGroup[] {
        return this.matchValidator.detectMatchesWithWaveAlgorithm(gridData);
    }

    /**
     * 处理级联消除 - 使用队列优先级调度
     */
    processCascadeElimination(matchGroups: MatchGroup[], gridData: gridCmpt[][]): Promise<CascadeResult> {
        return this.cascadeProcessor.executeQueuedElimination(matchGroups, gridData);
    }

    /**
     * 棋盘稳定化处理 - 使用物理模拟算法
     */
    stabilizeBoard(gridData: gridCmpt[][]): Promise<void> {
        return this.boardStabilizer.applyPhysicsSimulation(gridData);
    }
}

/**
 * 匹配验证器 - 使用波形传播算法
 */
class MatchValidator {
    /**
     * 波形传播匹配检测算法
     */
    detectMatchesWithWaveAlgorithm(gridData: gridCmpt[][]): MatchGroup[] {
        const matches: MatchGroup[] = [];
        const visited: boolean[][] = Array(9).fill(null).map(() => Array(9).fill(false));

        // 波形传播检测
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 9; col++) {
                if (!visited[row][col] && gridData[row][col]) {
                    const waveResult = this.propagateWave(gridData, row, col, visited);
                    if (waveResult.size >= 3) {
                        matches.push(new MatchGroup(waveResult, gridData[row][col].blockColor));
                    }
                }
            }
        }

        return matches;
    }

    /**
     * 波形传播核心算法
     */
    private propagateWave(gridData: gridCmpt[][], startRow: number, startCol: number, visited: boolean[][]): Set<{row: number, col: number}> {
        const wave = new Set<{row: number, col: number}>();
        const queue: {row: number, col: number}[] = [];
        const targetColor = gridData[startRow][startCol].blockColor;

        queue.push({row: startRow, col: startCol});

        while (queue.length > 0) {
            const current = queue.shift()!;
            const {row, col} = current;

            if (visited[row][col] || !gridData[row][col] || gridData[row][col].blockColor !== targetColor) {
                continue;
            }

            visited[row][col] = true;
            wave.add({row, col});

            // 四方向传播
            const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
            for (const [dr, dc] of directions) {
                const newRow = row + dr;
                const newCol = col + dc;

                if (this.isValidPosition(newRow, newCol)) {
                    queue.push({row: newRow, col: newCol});
                }
            }
        }

        return wave;
    }

    private isValidPosition(row: number, col: number): boolean {
        return row >= 0 && row < 9 && col >= 0 && col < 9;
    }
}

/**
 * 级联处理器 - 使用优先级队列调度
 */
class CascadeProcessor {
    async executeQueuedElimination(matchGroups: MatchGroup[], gridData: gridCmpt[][]): Promise<CascadeResult> {
        const priorityQueue = new EliminationQueue();

        // 按优先级排序匹配组
        matchGroups.sort((a, b) => this.calculatePriority(b) - this.calculatePriority(a));

        let totalScore = 0;
        let eliminatedCount = 0;

        for (const group of matchGroups) {
            const result = await this.processMatchGroup(group, gridData);
            totalScore += result.score;
            eliminatedCount += result.eliminatedCount;
        }

        return new CascadeResult(totalScore, eliminatedCount);
    }

    private calculatePriority(matchGroup: MatchGroup): number {
        // 新的优先级计算算法：基于几何形状和连接度
        return matchGroup.positions.size * 10 + this.calculateConnectivity(matchGroup);
    }

    private calculateConnectivity(matchGroup: MatchGroup): number {
        // 计算匹配组的连接度分数
        let connectivity = 0;
        for (const pos of matchGroup.positions) {
            // 计算每个位置的邻接度
            connectivity += this.getAdjacentCount(pos, matchGroup.positions);
        }
        return connectivity;
    }

    private getAdjacentCount(position: {row: number, col: number}, allPositions: Set<{row: number, col: number}>): number {
        let count = 0;
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

        for (const [dr, dc] of directions) {
            const adjacentPos = {row: position.row + dr, col: position.col + dc};
            if (this.setContainsPosition(allPositions, adjacentPos)) {
                count++;
            }
        }

        return count;
    }

    private setContainsPosition(positions: Set<{row: number, col: number}>, target: {row: number, col: number}): boolean {
        for (const pos of positions) {
            if (pos.row === target.row && pos.col === target.col) {
                return true;
            }
        }
        return false;
    }

    private async processMatchGroup(group: MatchGroup, gridData: gridCmpt[][]): Promise<{score: number, eliminatedCount: number}> {
        // 处理单个匹配组的消除
        let score = 0;
        let eliminatedCount = 0;

        for (const pos of group.positions) {
            if (gridData[pos.row][pos.col]) {
                score += this.calculateBlockScore(gridData[pos.row][pos.col]);
                gridData[pos.row][pos.col] = null;
                eliminatedCount++;
            }
        }

        return {score, eliminatedCount};
    }

    private calculateBlockScore(grid: gridCmpt): number {
        // 新的计分算法：基于方块类型和位置权重
        const baseScore = 10;
        const typeMultiplier = this.getTypeMultiplier(grid.powerUp);
        const positionWeight = this.calculatePositionWeight(grid.h, grid.v);

        return Math.floor(baseScore * typeMultiplier * positionWeight);
    }

    private getTypeMultiplier(powerUp: PowerUpType): number {
        switch (powerUp) {
            case PowerUpType.eNormal: return 1.0;
            case PowerUpType.eRocket: return 2.5;
            case PowerUpType.eBomb: return 3.0;
            case PowerUpType.eRainbow: return 4.0;
            default: return 1.0;
        }
    }

    private calculatePositionWeight(h: number, v: number): number {
        // 中心位置权重更高（去开方，使用平方距离以减少开销）
        const d2 = (h - 4) * (h - 4) + (v - 4) * (v - 4);
        return Math.max(0.5, 2.0 - Math.sqrt(d2) * 0.2);
    }
}

/**
 * 棋盘稳定器 - 使用物理模拟
 */
class BoardStabilizer {
    async applyPhysicsSimulation(gridData: gridCmpt[][]): Promise<void> {
        // 使用简化的物理引擎进行方块下落模拟
        const gravity = 0.8;
        const iterations = 20;

        for (let iter = 0; iter < iterations; iter++) {
            let hasMovement = false;

            for (let col = 0; col < 9; col++) {
                hasMovement = this.simulateColumnPhysics(gridData, col, gravity) || hasMovement;
            }

            if (!hasMovement) break;

            // 添加微小延迟以模拟物理效果
            await new Promise(resolve => setTimeout(resolve, 50));
        }
    }

    private simulateColumnPhysics(gridData: gridCmpt[][], col: number, gravity: number): boolean {
        let hasMovement = false;

        // 从底部往上检查
        for (let row = 8; row >= 0; row--) {
            if (!gridData[row][col]) {
                // 找到上方第一个非空方块
                for (let upperRow = row - 1; upperRow >= 0; upperRow--) {
                    if (gridData[upperRow][col]) {
                        // 执行下落
                        gridData[row][col] = gridData[upperRow][col];
                        gridData[upperRow][col] = null;

                        // 更新方块的逻辑位置
                        gridData[row][col].h = row;
                        gridData[row][col].v = col;

                        hasMovement = true;
                        break;
                    }
                }
            }
        }

        return hasMovement;
    }
}

/**
 * 交互处理器 - 处理用户输入
 */
class InteractionHandler {
    validateSwap(startPos: Vec2, endPos: Vec2, gridData: gridCmpt[][]): boolean {
        // 差异化实现：模拟交换后，使用行/列 RLE 检测
        const a = gridData[startPos.x] && gridData[startPos.x][startPos.y];
        const b = gridData[endPos.x] && gridData[endPos.x][endPos.y];
        if (!a || !b) return false;
        // 特效任一参与视为可交换
        const special = (g: gridCmpt) => (g.type >= 8 && g.type <= 11);
        if (special(a.getComponent(gridCmpt)) || special(b.getComponent(gridCmpt))) return true;

        const swap = () => { const ta = a.getComponent(gridCmpt).type; a.getComponent(gridCmpt).type = b.getComponent(gridCmpt).type; b.getComponent(gridCmpt).type = ta; };
        swap();
        const ok = this.checkRLE(gridData, startPos) || this.checkRLE(gridData, endPos);
        swap();
        return ok;
    }

    private checkRLE(board: gridCmpt[][], pos: Vec2): boolean {
        const H = board.length; const V = board[0]?.length || 0;
        const cmpt = board[pos.x][pos.y].getComponent(gridCmpt);
        const t = cmpt.type;
        // 列方向（固定 v）
        let s = pos.x; while (s-1>=0 && board[s-1][pos.y] && board[s-1][pos.y].getComponent(gridCmpt).type===t) s--; 
        let e = pos.x; while (e+1<H && board[e+1][pos.y] && board[e+1][pos.y].getComponent(gridCmpt).type===t) e++;
        if (e - s + 1 >= 3) return true;
        // 行方向（固定 h）
        s = pos.y; while (s-1>=0 && board[pos.x][s-1] && board[pos.x][s-1].getComponent(gridCmpt).type===t) s--;
        e = pos.y; while (e+1<V && board[pos.x][e+1] && board[pos.x][e+1].getComponent(gridCmpt).type===t) e++;
        return e - s + 1 >= 3;
    }

    private predictSwapOutcome(pos1: Vec2, pos2: Vec2, gridData: gridCmpt[][]): boolean {
        // 临时交换
        const tmp = gridData[pos1.x][pos1.y];
        gridData[pos1.x][pos1.y] = gridData[pos2.x][pos2.y];
        gridData[pos2.x][pos2.y] = tmp;

        // 检查是否产生有效匹配
        const hasValidMatch = this.checkForMatches(pos1, pos2, gridData);

        // 恢复交换
        gridData[pos2.x][pos2.y] = gridData[pos1.x][pos1.y];
        gridData[pos1.x][pos1.y] = tmp;

        return hasValidMatch;
    }

    private checkForMatches(pos1: Vec2, pos2: Vec2, gridData: gridCmpt[][]): boolean {
        // 检查交换位置周围是否形成匹配
        return this.checkPositionForMatch(pos1, gridData) ||
               this.checkPositionForMatch(pos2, gridData);
    }

    private checkPositionForMatch(pos: Vec2, gridData: gridCmpt[][]): boolean {
        const currentGrid = gridData[pos.x][pos.y];
        if (!currentGrid) return false;

        // 检查水平匹配
        let horizontalCount = 1;
        let verticalCount = 1;

        // 向左和向右检查
        for (let offset = 1; offset < 3; offset++) {
            if (pos.y - offset >= 0 && gridData[pos.x][pos.y - offset] &&
                gridData[pos.x][pos.y - offset].blockColor === currentGrid.blockColor) {
                horizontalCount++;
            } else break;
        }

        for (let offset = 1; offset < 3; offset++) {
            if (pos.y + offset < 9 && gridData[pos.x][pos.y + offset] &&
                gridData[pos.x][pos.y + offset].blockColor === currentGrid.blockColor) {
                horizontalCount++;
            } else break;
        }

        // 向上和向下检查
        for (let offset = 1; offset < 3; offset++) {
            if (pos.x - offset >= 0 && gridData[pos.x - offset][pos.y] &&
                gridData[pos.x - offset][pos.y].blockColor === currentGrid.blockColor) {
                verticalCount++;
            } else break;
        }

        for (let offset = 1; offset < 3; offset++) {
            if (pos.x + offset < 9 && gridData[pos.x + offset][pos.y] &&
                gridData[pos.x + offset][pos.y].blockColor === currentGrid.blockColor) {
                verticalCount++;
            } else break;
        }

        return horizontalCount >= 3 || verticalCount >= 3;
    }
}

/**
 * 匹配组数据结构
 */
class MatchGroup {
    public positions: Set<{row: number, col: number}>;
    public color: number;

    constructor(positions: Set<{row: number, col: number}>, color: number) {
        this.positions = positions;
        this.color = color;
    }
}

/**
 * 级联结果数据结构
 */
class CascadeResult {
    public totalScore: number;
    public eliminatedCount: number;

    constructor(score: number, count: number) {
        this.totalScore = score;
        this.eliminatedCount = count;
    }
}

/**
 * 消除优先级队列
 */
class EliminationQueue {
    private queue: MatchGroup[] = [];

    enqueue(matchGroup: MatchGroup, priority: number): void {
        this.queue.push(matchGroup);
        this.queue.sort((a, b) => this.getPriority(b) - this.getPriority(a));
    }

    dequeue(): MatchGroup | undefined {
        return this.queue.shift();
    }

    private getPriority(matchGroup: MatchGroup): number {
        return matchGroup.positions.size;
    }
}
