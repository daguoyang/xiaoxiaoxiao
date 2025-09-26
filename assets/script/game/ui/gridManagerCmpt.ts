/**
 * 星光消除游戏 - 网格管理器
 * 负责管理9x9游戏棋盘的创建、布局和维护
 */

import { _decorator, Component, Node, Prefab, Vec3, v3, instantiate } from 'cc';
import { Constant } from '../../definitions/enumConst';
import { ViewName } from '../../definitions/viewNameConst';
import { App } from '../../core/app';
import { ResLoadHelper } from '../../helpers/resLoadHelper';
import { blockCmpt } from './item/blockCmpt';
const { ccclass, property } = _decorator;

/** 星光消除网格配置接口 */
interface StarlightGridConfig {
    gridSize: { width: number, height: number };
    blockSpacing: number;
    borderConfig: StarlightBorderConfig;
}

/** 星光消除边框配置 */
interface StarlightBorderConfig {
    enableBorders: boolean;
    borderThickness: number;
    cornerRadius: number;
}

/** 星光消除网格状态枚举 */
export enum StarlightGridState {
    INITIALIZING = 0,
    READY = 1,
    ANIMATING = 2,
    DISABLED = 3
}

@ccclass('StarlightGameGridManager')
export class GameGridManager extends Component {
    /** 星光消除方块预制件 */
    private _starlightBlockPrefab: Prefab = null;

    /** 星光消除障碍物数组 */
    private _starlightObstacles: Node[] = [];

    /** 星光消除方块网格数组 */
    private _starlightBlockGrid: Node[][] = [];

    /** 星光消除位置网格数组 */
    private _starlightPositionGrid: Vec3[][] = [];

    /** 星光消除9x9棋盘配置 */
    private readonly STARLIGHT_GRID_ROWS: number = 9;
    private readonly STARLIGHT_GRID_COLS: number = 9;
    private readonly STARLIGHT_BLOCK_WIDTH: number = Constant.Width;

    /** 星光消除隐藏列表 */
    private _starlightHiddenCells: number[][] = [];

    /** 星光消除网格状态 */
    private _starlightGridState: StarlightGridState = StarlightGridState.INITIALIZING;

    /** 星光消除配置 */
    private _starlightConfig: StarlightGridConfig = {
        gridSize: { width: 9, height: 9 },
        blockSpacing: 0,
        borderConfig: {
            enableBorders: true,
            borderThickness: 2,
            cornerRadius: 5
        }
    };
    /** 初始化星光消除网格系统 */
    public async initGrid(): Promise<void> {
        this._starlightGridState = StarlightGridState.INITIALIZING;
        await this._loadStarlightBlockPrefab();
        this._initializeStarlightLayout();
        this._starlightGridState = StarlightGridState.READY;
    }

    /** 加载星光消除方块预制件 */
    private async _loadStarlightBlockPrefab(): Promise<void> {
        this._starlightBlockPrefab = await ResLoadHelper.loadPieces(ViewName.Pieces.block);
        if (!this._starlightBlockPrefab) {
            throw new Error('星光消除方块预制件加载失败');
        }
    }

    /** 初始化星光消除布局 */
    private _initializeStarlightLayout(): void {
        this._starlightHiddenCells = App.gameLogic.hideList || [];
        this._clearStarlightData();

        const blockSpacing = this._starlightConfig.blockSpacing;
        const blockWidth = this.STARLIGHT_BLOCK_WIDTH;

        for (let row = 0; row < this.STARLIGHT_GRID_ROWS; row++) {
            this._starlightBlockGrid.push([]);
            this._starlightPositionGrid.push([]);

            for (let col = 0; col < this.STARLIGHT_GRID_COLS; col++) {
                const position = this._calculateStarlightBlockPosition(row, col, blockWidth, blockSpacing);
                this._starlightPositionGrid[row][col] = position;

                if (this._isStarlightCellHidden(row, col)) {
                    this._starlightBlockGrid[row][col] = null;
                    continue;
                }

                const block = this._createStarlightBlock(row, col, position);
                this._starlightBlockGrid[row][col] = block;
            }
        }

        this._configureStarlightBorders();
    }

    /** 计算星光消除方块位置 */
    private _calculateStarlightBlockPosition(row: number, col: number, width: number, spacing: number): Vec3 {
        const totalWidth = width + spacing;
        const centerOffsetX = totalWidth * (this.STARLIGHT_GRID_ROWS - 1) / 2;
        const centerOffsetY = totalWidth * (this.STARLIGHT_GRID_COLS - 1) / 2;

        const x = totalWidth * row - centerOffsetX;
        const y = totalWidth * col - centerOffsetY;

        return v3(x, y, 1);
    }

    /** 检查星光消除单元格是否隐藏 */
    private _isStarlightCellHidden(row: number, col: number): boolean {
        return App.gameLogic.checkInHideList(row, col);
    }

    /** 配置星光消除边框 */
    private _configureStarlightBorders(): void {
        if (!this._starlightConfig.borderConfig.enableBorders) {
            return;
        }

        for (let row = 0; row < this.STARLIGHT_GRID_ROWS; row++) {
            for (let col = 0; col < this.STARLIGHT_GRID_COLS; col++) {
                const currentBlock = this._starlightBlockGrid[row][col];
                if (!currentBlock) continue;

                const neighbors = this._getStarlightNeighbors(row, col);
                currentBlock.getComponent(blockCmpt).handleBorders(
                    neighbors.top,
                    neighbors.bottom,
                    neighbors.left,
                    neighbors.right
                );
            }
        }
    }

    /** 获取星光消除相邻方块 */
    private _getStarlightNeighbors(row: number, col: number): {
        top: Node | null,
        bottom: Node | null,
        left: Node | null,
        right: Node | null
    } {
        return {
            top: (col + 1 < this.STARLIGHT_GRID_COLS) ? this._starlightBlockGrid[row][col + 1] : null,
            bottom: (col - 1 >= 0) ? this._starlightBlockGrid[row][col - 1] : null,
            left: (row - 1 >= 0) ? this._starlightBlockGrid[row - 1][col] : null,
            right: (row + 1 < this.STARLIGHT_GRID_ROWS) ? this._starlightBlockGrid[row + 1][col] : null
        };
    }

    /** 创建星光消除方块 */
    private _createStarlightBlock(row: number, col: number, position: Vec3 = null): Node {
        const block = instantiate(this._starlightBlockPrefab);
        this.node.addChild(block);

        const blockComponent = block.getComponent(blockCmpt);
        blockComponent.initData(row, col);

        if (position) {
            block.setPosition(position);
        }

        App.event.emit('starlight_block_created', { row, col, block });
        return block;
    }

    /** 清理星光消除数据 */
    private _clearStarlightData(): void {
        if (this._starlightBlockGrid.length === 0) return;

        this._starlightGridState = StarlightGridState.DISABLED;

        // 销毁所有方块
        for (let row = 0; row < this.STARLIGHT_GRID_ROWS; row++) {
            for (let col = 0; col < this.STARLIGHT_GRID_COLS; col++) {
                const block = this._starlightBlockGrid[row]?.[col];
                if (block) {
                    block.destroy();
                }
            }
        }

        // 销毁障碍物
        this._starlightObstacles.forEach(obstacle => obstacle.destroy());

        // 重置数组
        this._starlightObstacles = [];
        this._starlightBlockGrid = [];
        this._starlightPositionGrid = [];

        App.event.emit('starlight_grid_cleared');
    }

    /** 获取星光消除网格状态 */
    public getStarlightGridState(): StarlightGridState {
        return this._starlightGridState;
    }

    /** 获取星光消除方块网格 */
    public getStarlightBlockGrid(): Node[][] {
        return this._starlightBlockGrid;
    }
}


