import { Node } from "cc";
import { PowerUpType, Bomb } from "../../definitions/enumConst";
import { SingletonClass } from "../../core/singletonClass";
import { gridCmpt } from "../ui/item/gridCmpt";
import { RegionMatchDetector, MatchResult } from "./regionMatchDetector";
import { EffectEventQueue, EffectEvent } from "./effectEventQueue";
import { ScoreCalculator } from "./scoreCalculator";
import { DynamicLevelGenerator } from "../level/dynamicLevelGenerator";

export enum GameState {
    Idle = 'idle',
    PlayerInput = 'player_input',
    Processing = 'processing',
    Animating = 'animating',
    Victory = 'victory',
    Defeat = 'defeat',
    Paused = 'paused'
}

export enum CellType {
    Empty = 0,
    Normal = 1,
    Blocked = 2,
    Special = 3
}

export enum MatchPattern {
    None = 'none',
    Line3 = 'line3',
    Line4 = 'line4',
    Line5Plus = 'line5plus',
    LShape = 'lshape',
    TShape = 'tshape',
    Cross = 'cross'
}

export interface GameConfiguration {
    boardWidth: number;
    boardHeight: number;
    maxMoves: number;
    targetScore: number;
    candyTypes: number;
    specialEffects: boolean;
    chainReactionDepth: number;
    difficultyMultiplier: number;
}

export interface CellPosition {
    row: number;
    col: number;
}

export interface SwapOperation {
    from: CellPosition;
    to: CellPosition;
    timestamp: number;
    isValid: boolean;
}

export interface MatchGroup {
    id: string;
    pattern: MatchPattern;
    cells: CellPosition[];
    centerCell: CellPosition;
    strength: number;
    generatedPowerUp?: number;
}

export interface GameMetrics {
    totalMoves: number;
    currentScore: number;
    longestChain: number;
    specialCandiesCreated: number;
    powerUpsActivated: number;
    timeElapsed: number;
}

class BoardStateManager {
    private boardState: CellType[][];
    private candyTypes: number[][];
    private width: number;
    private height: number;

    constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
        this.initializeBoard();
    }

    private initializeBoard(): void {
        this.boardState = Array(this.height).fill(null).map(() =>
            Array(this.width).fill(CellType.Normal)
        );
        this.candyTypes = Array(this.height).fill(null).map(() =>
            Array(this.width).fill(0)
        );
    }

    public getCellType(pos: CellPosition): CellType {
        if (this.isValidPosition(pos)) {
            return this.boardState[pos.row][pos.col];
        }
        return CellType.Blocked;
    }

    public setCellType(pos: CellPosition, type: CellType): void {
        if (this.isValidPosition(pos)) {
            this.boardState[pos.row][pos.col] = type;
        }
    }

    public getCandyType(pos: CellPosition): number {
        if (this.isValidPosition(pos)) {
            return this.candyTypes[pos.row][pos.col];
        }
        return 0;
    }

    public setCandyType(pos: CellPosition, type: number): void {
        if (this.isValidPosition(pos)) {
            this.candyTypes[pos.row][pos.col] = type;
        }
    }

    public isValidPosition(pos: CellPosition): boolean {
        return pos.row >= 0 && pos.row < this.height &&
               pos.col >= 0 && pos.col < this.width;
    }

    public applyObstacles(obstacles: CellPosition[]): void {
        for (const obstacle of obstacles) {
            this.setCellType(obstacle, CellType.Blocked);
        }
    }

    public getNeighbors(pos: CellPosition): CellPosition[] {
        const neighbors: CellPosition[] = [];
        const directions = [
            { row: -1, col: 0 }, { row: 1, col: 0 },
            { row: 0, col: -1 }, { row: 0, col: 1 }
        ];

        for (const dir of directions) {
            const newPos = {
                row: pos.row + dir.row,
                col: pos.col + dir.col
            };
            if (this.isValidPosition(newPos)) {
                neighbors.push(newPos);
            }
        }
        return neighbors;
    }
}

class MatchDetectionEngine {
    private boardManager: BoardStateManager;

    constructor(boardManager: BoardStateManager) {
        this.boardManager = boardManager;
    }

    public detectAllMatches(): MatchGroup[] {
        const matches: MatchGroup[] = [];
        const visited = new Set<string>();

        for (let row = 0; row < this.boardManager['height']; row++) {
            for (let col = 0; col < this.boardManager['width']; col++) {
                const pos = { row, col };
                const key = `${row},${col}`;

                if (visited.has(key) || this.boardManager.getCellType(pos) !== CellType.Normal) {
                    continue;
                }

                const horizontalMatch = this.findHorizontalMatch(pos);
                const verticalMatch = this.findVerticalMatch(pos);

                if (horizontalMatch.length >= 3) {
                    const match = this.createMatchGroup(horizontalMatch, 'horizontal');
                    matches.push(match);
                    horizontalMatch.forEach(cell => visited.add(`${cell.row},${cell.col}`));
                }

                if (verticalMatch.length >= 3) {
                    const match = this.createMatchGroup(verticalMatch, 'vertical');
                    matches.push(match);
                    verticalMatch.forEach(cell => visited.add(`${cell.row},${cell.col}`));
                }
            }
        }

        return this.consolidateMatches(matches);
    }

    private findHorizontalMatch(startPos: CellPosition): CellPosition[] {
        const candyType = this.boardManager.getCandyType(startPos);
        const match = [startPos];

        for (let col = startPos.col + 1; col < this.boardManager['width']; col++) {
            const pos = { row: startPos.row, col };
            if (this.boardManager.getCandyType(pos) === candyType &&
                this.boardManager.getCellType(pos) === CellType.Normal) {
                match.push(pos);
            } else {
                break;
            }
        }

        return match;
    }

    private findVerticalMatch(startPos: CellPosition): CellPosition[] {
        const candyType = this.boardManager.getCandyType(startPos);
        const match = [startPos];

        for (let row = startPos.row + 1; row < this.boardManager['height']; row++) {
            const pos = { row, col: startPos.col };
            if (this.boardManager.getCandyType(pos) === candyType &&
                this.boardManager.getCellType(pos) === CellType.Normal) {
                match.push(pos);
            } else {
                break;
            }
        }

        return match;
    }

    private createMatchGroup(cells: CellPosition[], direction: string): MatchGroup {
        const pattern = this.determineMatchPattern(cells, direction);
        const centerCell = this.findCenterCell(cells);
        const strength = cells.length;

        return {
            id: this.generateMatchId(),
            pattern,
            cells,
            centerCell,
            strength,
            generatedPowerUp: this.calculatePowerUp(pattern, strength)
        };
    }

    private determineMatchPattern(cells: CellPosition[], direction: string): MatchPattern {
        const length = cells.length;

        if (length === 3) return MatchPattern.Line3;
        if (length === 4) return MatchPattern.Line4;
        if (length >= 5) return MatchPattern.Line5Plus;

        return MatchPattern.None;
    }

    private findCenterCell(cells: CellPosition[]): CellPosition {
        const midIndex = Math.floor(cells.length / 2);
        return cells[midIndex];
    }

    private calculatePowerUp(pattern: MatchPattern, strength: number): number {
        switch (pattern) {
            case MatchPattern.Line4:
                return Bomb.hor;
            case MatchPattern.Line5Plus:
                return Bomb.allSame;
            case MatchPattern.LShape:
            case MatchPattern.TShape:
                return Bomb.bomb;
            case MatchPattern.Cross:
                return Bomb.allSame;
            default:
                return 0;
        }
    }

    private consolidateMatches(matches: MatchGroup[]): MatchGroup[] {
        return matches;
    }

    private generateMatchId(): string {
        return `match_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    }
}

class ProceduralLevelGenerator {
    private readonly patterns: Array<{
        name: string;
        obstacles: CellPosition[];
        difficulty: number;
    }>;

    constructor() {
        this.patterns = this.initializePatterns();
    }

    private initializePatterns(): Array<{name: string; obstacles: CellPosition[]; difficulty: number}> {
        return [
            {
                name: 'corners',
                obstacles: [
                    { row: 0, col: 0 }, { row: 0, col: 8 },
                    { row: 8, col: 0 }, { row: 8, col: 8 }
                ],
                difficulty: 1
            },
            {
                name: 'cross_center',
                obstacles: [
                    { row: 4, col: 2 }, { row: 4, col: 3 }, { row: 4, col: 5 }, { row: 4, col: 6 },
                    { row: 2, col: 4 }, { row: 3, col: 4 }, { row: 5, col: 4 }, { row: 6, col: 4 }
                ],
                difficulty: 2
            },
            {
                name: 'diamond',
                obstacles: [
                    { row: 2, col: 4 }, { row: 3, col: 3 }, { row: 3, col: 5 },
                    { row: 4, col: 2 }, { row: 4, col: 6 }, { row: 5, col: 3 }, { row: 5, col: 5 }, { row: 6, col: 4 }
                ],
                difficulty: 3
            }
        ];
    }

    public generateLevel(levelNumber: number): CellPosition[] {
        const basePattern = this.patterns[levelNumber % this.patterns.length];
        const obstacles = [...basePattern.obstacles];

        const additionalObstacles = this.generateAdditionalObstacles(levelNumber);
        obstacles.push(...additionalObstacles);

        return this.removeDuplicates(obstacles);
    }

    private generateAdditionalObstacles(levelNumber: number): CellPosition[] {
        const obstacles: CellPosition[] = [];
        const count = Math.min(Math.floor(levelNumber / 10), 15);

        for (let i = 0; i < count; i++) {
            const seed = levelNumber * 31 + i * 17;
            const row = Math.abs(seed * 7) % 9;
            const col = Math.abs(seed * 11) % 9;
            obstacles.push({ row, col });
        }

        return obstacles;
    }

    private removeDuplicates(obstacles: CellPosition[]): CellPosition[] {
        const unique = new Map<string, CellPosition>();
        for (const obstacle of obstacles) {
            const key = `${obstacle.row},${obstacle.col}`;
            unique.set(key, obstacle);
        }
        return Array.from(unique.values());
    }
}

export class PlayfieldEngine extends SingletonClass<PlayfieldEngine> {
    private gameState: GameState = GameState.Idle;
    private configuration: GameConfiguration;
    private boardManager: BoardStateManager;
    private matchDetector: MatchDetectionEngine;
    private levelGenerator: ProceduralLevelGenerator;
    private gameMetrics: GameMetrics;

    private animationQueue: Array<() => Promise<void>> = [];
    private isProcessingAnimations: boolean = false;

    public rewardGold: number = 100;
    public curLevel: number = 1;
    public blockCount: number = 5;
    public toolsArr: number[] = [];
    public hideList: CellPosition[] = [];
    public hideFullList: number[][] = [];

    // 根据消除元素数量和形状确定炸弹类型
    public getBombType(items: any[], shapeInfo?: { isHorizontal?: boolean, isVertical?: boolean, isLT?: boolean }): number {
        const length = items.length;

        if (length >= 5) {
            if (shapeInfo?.isLT) {
                // T/L形状五消 - 炸弹
                return 10; // Bomb.bomb
            } else if (shapeInfo?.isHorizontal || shapeInfo?.isVertical) {
                // 直线五消 - 彩色炸弹
                return 11; // Bomb.allSame / PowerUpType.RAINBOW_STRIKE
            } else {
                // 检查是否为复杂形状（兼容旧逻辑）
                const isComplexShape = this.isComplexFiveMatchShape(items);
                if (isComplexShape) {
                    return 10; // T/L形状 → 炸弹
                } else {
                    return 11; // 直线 → 彩色炸弹
                }
            }
        } else if (length === 4) {
            if (shapeInfo?.isLT) {
                // T/L形状四消 - 炸弹
                return 10; // Bomb.bomb
            } else if (shapeInfo?.isHorizontal) {
                // 横向四消 - 竖向导弹
                return 8; // ver missile
            } else if (shapeInfo?.isVertical) {
                // 竖向四消 - 横向导弹
                return 9; // hor missile
            } else {
                // 检查形状（兼容旧逻辑）
                const matchShape = this.detectMatchShape(items);
                if (matchShape === 'horizontal') {
                    return 8; // 横消 → 竖导弹
                } else if (matchShape === 'vertical') {
                    return 9; // 竖消 → 横导弹
                } else {
                    return 10; // 其他形状 → 炸弹
                }
            }
        } else {
            return Math.floor(Math.random() * this.blockCount); // 普通类型
        }
    }

    // 检测匹配形状
    private detectMatchShape(items: any[]): 'horizontal' | 'vertical' | 'complex' {
        if (items.length < 3) return 'complex';

        const positions = items.map(item => ({ h: item.h, v: item.v }));
        const hPositions = positions.map(p => p.h);
        const vPositions = positions.map(p => p.v);

        const hRange = Math.max(...hPositions) - Math.min(...hPositions);
        const vRange = Math.max(...vPositions) - Math.min(...vPositions);

        if (hRange === 0) {
            return 'vertical'; // 竖直线
        } else if (vRange === 0) {
            return 'horizontal'; // 水平线
        } else {
            return 'complex'; // 复杂形状
        }
    }

    // 检查是否为复杂的五消形状（L/T/十字）
    private isComplexFiveMatchShape(items: any[]): boolean {
        if (items.length < 5) return false;

        // 获取所有位置坐标
        const positions = items.map(item => ({ h: item.h, v: item.v }));

        // 计算水平和垂直的覆盖范围
        const hPositions = positions.map(p => p.h);
        const vPositions = positions.map(p => p.v);
        const hRange = Math.max(...hPositions) - Math.min(...hPositions);
        const vRange = Math.max(...vPositions) - Math.min(...vPositions);

        // 如果只有一个方向有范围，说明是直线
        if (hRange === 0 || vRange === 0) {
            return false; // 纯直线，不是复杂形状
        }

        // 检查是否有交叉点（L/T/十字的特征）
        // 复杂形状应该有至少一个位置在两个方向上都有邻接元素
        for (const pos of positions) {
            let horizontalNeighbors = 0;
            let verticalNeighbors = 0;

            for (const other of positions) {
                if (other.h === pos.h && Math.abs(other.v - pos.v) === 1) {
                    horizontalNeighbors++;
                }
                if (other.v === pos.v && Math.abs(other.h - pos.h) === 1) {
                    verticalNeighbors++;
                }
            }

            // 如果有位置在两个方向都有邻接，说明是交叉形状
            if (horizontalNeighbors > 0 && verticalNeighbors > 0) {
                return true;
            }
        }

        return false; // 没有找到交叉点，可能是简单的直线
    }

    // 兼容性方法 - 检查从指定位置往下是否全部都在隐藏列表中
    public checkAllInHideList(h: number, v: number): boolean {
        // 从当前位置往下检查，直到棋盘底部
        for (let j = v; j >= 0; j--) {
            if (!this.checkInHideList(h, j)) {
                return false; // 找到一个不在隐藏列表中的位置
            }
        }
        return true; // 全部都在隐藏列表中
    }

    // 删除这个重复的方法，使用下面第730行的原始方法

    constructor() {
        super();
        this.initializeDefaultConfiguration();
    }

    protected onInit(...args: any[]) {
        console.log("🎮 现代化消除游戏引擎初始化");
        this.initializeGameSystems();
        this.resetGameMetrics();
    }

    private initializeDefaultConfiguration(): void {
        this.configuration = {
            boardWidth: 9,
            boardHeight: 9,
            maxMoves: 30,
            targetScore: 10000,
            candyTypes: 6,
            specialEffects: true,
            chainReactionDepth: 10,
            difficultyMultiplier: 1.0
        };
    }

    private initializeGameSystems(): void {
        this.boardManager = new BoardStateManager(
            this.configuration.boardWidth,
            this.configuration.boardHeight
        );
        this.matchDetector = new MatchDetectionEngine(this.boardManager);
        this.levelGenerator = new ProceduralLevelGenerator();
    }

    private resetGameMetrics(): void {
        this.gameMetrics = {
            totalMoves: 0,
            currentScore: 0,
            longestChain: 0,
            specialCandiesCreated: 0,
            powerUpsActivated: 0,
            timeElapsed: 0
        };
    }

    public async startLevel(levelNumber: number): Promise<void> {
        this.curLevel = levelNumber;
        this.gameState = GameState.Idle;

        const obstacles = this.levelGenerator.generateLevel(levelNumber);
        this.hideList = obstacles;
        this.boardManager.applyObstacles(obstacles);

        await this.initializeBoardCandies();
        this.gameState = GameState.PlayerInput;

        console.log(`🎯 关卡${levelNumber}开始 - ${obstacles.length}个障碍物`);
    }

    private async initializeBoardCandies(): Promise<void> {
        for (let row = 0; row < this.configuration.boardHeight; row++) {
            for (let col = 0; col < this.configuration.boardWidth; col++) {
                const pos = { row, col };
                if (this.boardManager.getCellType(pos) === CellType.Normal) {
                    const candyType = this.generateRandomCandyType();
                    this.boardManager.setCandyType(pos, candyType);
                }
            }
        }

        await this.removeInitialMatches();
    }

    private generateRandomCandyType(): number {
        return Math.floor(Math.random() * this.configuration.candyTypes) + 1;
    }

    private async removeInitialMatches(): Promise<void> {
        let attempts = 0;
        const maxAttempts = 50;

        while (attempts < maxAttempts) {
            const matches = this.matchDetector.detectAllMatches();
            if (matches.length === 0) break;

            for (const match of matches) {
                for (const cell of match.cells) {
                    const newType = this.generateRandomCandyType();
                    this.boardManager.setCandyType(cell, newType);
                }
            }
            attempts++;
        }

        if (attempts >= maxAttempts) {
            console.warn("⚠️ 无法完全移除初始匹配，使用当前状态");
        }
    }

    public async executeSwap(from: CellPosition, to: CellPosition): Promise<boolean> {
        if (this.gameState !== GameState.PlayerInput) {
            return false;
        }

        const swapOperation: SwapOperation = {
            from,
            to,
            timestamp: Date.now(),
            isValid: this.validateSwap(from, to)
        };

        if (!swapOperation.isValid) {
            return false;
        }

        this.gameState = GameState.Processing;
        await this.performSwap(from, to);

        const matches = this.matchDetector.detectAllMatches();
        if (matches.length > 0) {
            await this.processMatches(matches);
            this.gameMetrics.totalMoves++;
        } else {
            await this.revertSwap(from, to);
        }

        this.gameState = GameState.PlayerInput;
        return true;
    }

    private validateSwap(from: CellPosition, to: CellPosition): boolean {
        if (!this.boardManager.isValidPosition(from) || !this.boardManager.isValidPosition(to)) {
            return false;
        }

        if (this.boardManager.getCellType(from) !== CellType.Normal ||
            this.boardManager.getCellType(to) !== CellType.Normal) {
            return false;
        }

        const neighbors = this.boardManager.getNeighbors(from);
        return neighbors.some(neighbor => neighbor.row === to.row && neighbor.col === to.col);
    }

    private async performSwap(from: CellPosition, to: CellPosition): Promise<void> {
        const fromType = this.boardManager.getCandyType(from);
        const toType = this.boardManager.getCandyType(to);

        this.boardManager.setCandyType(from, toType);
        this.boardManager.setCandyType(to, fromType);

        await this.animateSwap(from, to);
    }

    private async revertSwap(from: CellPosition, to: CellPosition): Promise<void> {
        await this.performSwap(to, from);
    }

    private async processMatches(matches: MatchGroup[]): Promise<void> {
        let chainCount = 0;
        let currentMatches = matches;

        while (currentMatches.length > 0 && chainCount < this.configuration.chainReactionDepth) {
            chainCount++;

            await this.executeMatchEffects(currentMatches);
            await this.applyCandyGravity();
            await this.fillEmptyCells();

            const score = this.calculateMatchScore(currentMatches, chainCount);
            this.gameMetrics.currentScore += score;

            this.gameMetrics.longestChain = Math.max(this.gameMetrics.longestChain, chainCount);

            currentMatches = this.matchDetector.detectAllMatches();

            console.log(`🔗 连锁反应 ${chainCount}: ${currentMatches.length} 个匹配，得分: ${score}`);
        }

        console.log(`✅ 连锁完成 - 总层数: ${chainCount}, 当前得分: ${this.gameMetrics.currentScore}`);
    }

    private async executeMatchEffects(matches: MatchGroup[]): Promise<void> {
        for (const match of matches) {
            for (const cell of match.cells) {
                this.boardManager.setCellType(cell, CellType.Empty);
                this.boardManager.setCandyType(cell, 0);
            }

            if (match.generatedPowerUp) {
                this.boardManager.setCandyType(match.centerCell, match.generatedPowerUp);
                this.boardManager.setCellType(match.centerCell, CellType.Special);
                this.gameMetrics.specialCandiesCreated++;
            }

            await this.animateMatchExplosion(match);
        }
    }

    private async applyCandyGravity(): Promise<void> {
        for (let col = 0; col < this.configuration.boardWidth; col++) {
            let writeIndex = this.configuration.boardHeight - 1;

            for (let row = this.configuration.boardHeight - 1; row >= 0; row--) {
                const pos = { row, col };
                if (this.boardManager.getCellType(pos) === CellType.Normal ||
                    this.boardManager.getCellType(pos) === CellType.Special) {

                    if (writeIndex !== row) {
                        const writePos = { row: writeIndex, col };
                        const candyType = this.boardManager.getCandyType(pos);
                        const cellType = this.boardManager.getCellType(pos);

                        this.boardManager.setCandyType(writePos, candyType);
                        this.boardManager.setCellType(writePos, cellType);

                        this.boardManager.setCandyType(pos, 0);
                        this.boardManager.setCellType(pos, CellType.Empty);
                    }
                    writeIndex--;
                }
            }
        }

        await this.animateGravity();
    }

    private async fillEmptyCells(): Promise<void> {
        for (let col = 0; col < this.configuration.boardWidth; col++) {
            for (let row = this.configuration.boardHeight - 1; row >= 0; row--) {
                const pos = { row, col };
                if (this.boardManager.getCellType(pos) === CellType.Empty) {
                    const candyType = this.generateRandomCandyType();
                    this.boardManager.setCandyType(pos, candyType);
                    this.boardManager.setCellType(pos, CellType.Normal);
                }
            }
        }

        await this.animateFallIn();
    }

    private calculateMatchScore(matches: MatchGroup[], chainMultiplier: number): number {
        let score = 0;
        for (const match of matches) {
            const baseScore = match.strength * 100;
            const patternBonus = this.getPatternBonus(match.pattern);
            score += (baseScore + patternBonus) * chainMultiplier;
        }
        return score;
    }

    private getPatternBonus(pattern: MatchPattern): number {
        switch (pattern) {
            case MatchPattern.Line3: return 0;
            case MatchPattern.Line4: return 200;
            case MatchPattern.Line5Plus: return 500;
            case MatchPattern.LShape: return 300;
            case MatchPattern.TShape: return 400;
            case MatchPattern.Cross: return 1000;
            default: return 0;
        }
    }

    private async animateSwap(from: CellPosition, to: CellPosition): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 200));
    }

    private async animateMatchExplosion(match: MatchGroup): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 150));
    }

    private async animateGravity(): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 300));
    }

    private async animateFallIn(): Promise<void> {
        await new Promise(resolve => setTimeout(resolve, 200));
    }

    public getGameMetrics(): GameMetrics {
        return { ...this.gameMetrics };
    }

    public getGameState(): GameState {
        return this.gameState;
    }

    public checkInHideList(row: number, col: number): boolean {
        return this.hideList.some(pos => pos.row === row && pos.col === col);
    }

    public resetHdeList(levelNumber: number): void {
        const obstacles = this.levelGenerator.generateLevel(levelNumber);
        this.hideList = obstacles;
        console.log(`✅ 关卡${levelNumber}生成 - ${obstacles.length}个障碍物`);
    }

    public isNeighbor(pos1: CellPosition | any, pos2: CellPosition | any): boolean {
        // 处理 gridCmpt 对象格式
        let row1: number, col1: number, row2: number, col2: number;

        if (pos1 && pos1.data) {
            // gridCmpt 格式: {data: {h, v}}
            row1 = pos1.data.h;
            col1 = pos1.data.v;
        } else if (pos1 && typeof pos1.row !== 'undefined') {
            // CellPosition 格式: {row, col}
            row1 = pos1.row;
            col1 = pos1.col;
        } else {
            return false;
        }

        if (pos2 && pos2.data) {
            // gridCmpt 格式: {data: {h, v}}
            row2 = pos2.data.h;
            col2 = pos2.data.v;
        } else if (pos2 && typeof pos2.row !== 'undefined') {
            // CellPosition 格式: {row, col}
            row2 = pos2.row;
            col2 = pos2.col;
        } else {
            return false;
        }

        const rowDiff = Math.abs(row1 - row2);
        const colDiff = Math.abs(col1 - col2);

        return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
    }

    public isSamePosition(pos1: CellPosition, pos2: CellPosition): boolean {
        return pos1.row === pos2.row && pos1.col === pos2.col;
    }

    public isValidLevel(): boolean {
        return this.gameMetrics.currentScore >= this.configuration.targetScore ||
               this.gameMetrics.totalMoves < this.configuration.maxMoves;
    }

    protected onDestroy(): void {
        this.animationQueue.length = 0;
        console.log("🎮 现代化消除游戏引擎已清理");
    }
}

