import { CellPosition, CellType } from "./PlayfieldEngine";

interface DropTask {
    from: CellPosition;
    to: CellPosition;
    distance: number;
    speed: number;
    candyType: number;
    cellType: CellType;
}

export class PhysicsFallSystem {
    private dropQueue: DropTask[] = [];
    private width: number;
    private height: number;
    private getCellTypeCallback: (pos: CellPosition) => CellType;
    private getCandyTypeCallback: (pos: CellPosition) => number;
    private setCellTypeCallback: (pos: CellPosition, type: CellType) => void;
    private setCandyTypeCallback: (pos: CellPosition, type: number) => void;

    constructor(
        width: number,
        height: number,
        getCellType: (pos: CellPosition) => CellType,
        getCandyType: (pos: CellPosition) => number,
        setCellType: (pos: CellPosition, type: CellType) => void,
        setCandyType: (pos: CellPosition, type: number) => void
    ) {
        this.width = width;
        this.height = height;
        this.getCellTypeCallback = getCellType;
        this.getCandyTypeCallback = getCandyType;
        this.setCellTypeCallback = setCellType;
        this.setCandyTypeCallback = setCandyType;
    }

    async executeFalling(): Promise<void> {
        const voidCells = this.scanVoids();

        for (let targetRow = this.height - 1; targetRow >= 0; targetRow--) {
            const rowDrops = this.planRowDrops(targetRow, voidCells);

            rowDrops.forEach(drop => {
                drop.speed = Math.sqrt(drop.distance * 2);
                this.dropQueue.push(drop);
            });
        }

        await this.animateDrops();
    }

    private scanVoids(): Map<number, number[]> {
        const voids = new Map<number, number[]>();

        for (let col = 0; col < this.width; col++) {
            const colVoids: number[] = [];
            for (let row = 0; row < this.height; row++) {
                const pos = { row, col };
                if (this.isEmpty(pos)) {
                    colVoids.push(row);
                }
            }
            if (colVoids.length > 0) {
                voids.set(col, colVoids);
            }
        }

        return voids;
    }

    private planRowDrops(targetRow: number, voids: Map<number, number[]>): DropTask[] {
        const drops: DropTask[] = [];

        for (let col = 0; col < this.width; col++) {
            const colVoids = voids.get(col) || [];
            const nearVoid = colVoids.find(r => r >= targetRow);

            if (nearVoid !== undefined) {
                const srcRow = this.findAbove(nearVoid, col);
                if (srcRow >= 0) {
                    const srcPos = { row: srcRow, col };
                    const destPos = { row: nearVoid, col };

                    drops.push({
                        from: srcPos,
                        to: destPos,
                        distance: nearVoid - srcRow,
                        speed: 0,
                        candyType: this.getCandyTypeCallback(srcPos),
                        cellType: this.getCellTypeCallback(srcPos)
                    });
                }
            }
        }

        return drops;
    }

    private findAbove(voidRow: number, col: number): number {
        for (let row = voidRow - 1; row >= 0; row--) {
            const pos = { row, col };
            const cellType = this.getCellTypeCallback(pos);
            if (cellType === CellType.Normal || cellType === CellType.Special) {
                return row;
            }
        }
        return -1;
    }

    private isEmpty(pos: CellPosition): boolean {
        return this.getCellTypeCallback(pos) === CellType.Empty;
    }

    private async animateDrops(): Promise<void> {
        this.dropQueue.forEach(drop => {
            this.setCandyTypeCallback(drop.to, drop.candyType);
            this.setCellTypeCallback(drop.to, drop.cellType);

            this.setCandyTypeCallback(drop.from, 0);
            this.setCellTypeCallback(drop.from, CellType.Empty);
        });

        this.dropQueue = [];

        await new Promise(resolve => setTimeout(resolve, 300));
    }
}