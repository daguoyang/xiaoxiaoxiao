import { CellPosition, CellType, MatchPattern } from "./PlayfieldEngine";
import { gridCmpt } from "../ui/item/gridCmpt";

export interface MatchGroup {
    cells: CellPosition[];
    pattern: MatchPattern;
    candyType: number;
}

export class IncrementalMatcher {
    private dirtyZones = new Set<string>();
    private boardWidth: number;
    private boardHeight: number;
    private getCellTypeCallback: (pos: CellPosition) => CellType;
    private getCandyTypeCallback: (pos: CellPosition) => number;
    private isValidPosCallback: (pos: CellPosition) => boolean;

    constructor(
        width: number,
        height: number,
        getCellType: (pos: CellPosition) => CellType,
        getCandyType: (pos: CellPosition) => number,
        isValidPos: (pos: CellPosition) => boolean
    ) {
        this.boardWidth = width;
        this.boardHeight = height;
        this.getCellTypeCallback = getCellType;
        this.getCandyTypeCallback = getCandyType;
        this.isValidPosCallback = isValidPos;
    }

    markChanged(pos: CellPosition, radius = 2) {
        for (let dr = -radius; dr <= radius; dr++) {
            for (let dc = -radius; dc <= radius; dc++) {
                const r = pos.row + dr;
                const c = pos.col + dc;
                if (r >= 0 && r < this.boardHeight && c >= 0 && c < this.boardWidth) {
                    this.dirtyZones.add(`${r},${c}`);
                }
            }
        }
    }

    markFullBoard() {
        for (let row = 0; row < this.boardHeight; row++) {
            for (let col = 0; col < this.boardWidth; col++) {
                this.dirtyZones.add(`${row},${col}`);
            }
        }
    }

    detectCombos(): MatchGroup[] {
        const results: MatchGroup[] = [];
        const checked = new Map<string, boolean>();

        for (const zone of this.dirtyZones) {
            if (checked.has(zone)) continue;

            const [r, c] = zone.split(',').map(Number);
            const startPos = { row: r, col: c };

            if (this.getCellTypeCallback(startPos) !== CellType.Normal) {
                checked.set(zone, true);
                continue;
            }

            const cluster = this.floodFill(startPos, checked);

            if (cluster.length >= 3) {
                const pattern = this.determinePattern(cluster);
                const candyType = this.getCandyTypeCallback(startPos);
                results.push({
                    cells: cluster,
                    pattern: pattern,
                    candyType: candyType
                });
            }
        }

        this.dirtyZones.clear();
        return results;
    }

    private floodFill(start: CellPosition, visited: Map<string, boolean>): CellPosition[] {
        const stack = [start];
        const cluster: CellPosition[] = [];
        const targetType = this.getCandyTypeCallback(start);

        while (stack.length > 0) {
            const pos = stack.pop()!;
            const key = `${pos.row},${pos.col}`;

            if (visited.has(key)) continue;
            visited.set(key, true);

            if (!this.isValidPosCallback(pos)) continue;
            if (this.getCellTypeCallback(pos) !== CellType.Normal) continue;
            if (this.getCandyTypeCallback(pos) !== targetType) continue;

            cluster.push(pos);

            stack.push(
                { row: pos.row + 1, col: pos.col },
                { row: pos.row - 1, col: pos.col },
                { row: pos.row, col: pos.col + 1 },
                { row: pos.row, col: pos.col - 1 }
            );
        }

        return cluster;
    }

    private determinePattern(cluster: CellPosition[]): MatchPattern {
        if (cluster.length < 3) return MatchPattern.None;

        const rows = new Set(cluster.map(c => c.row));
        const cols = new Set(cluster.map(c => c.col));

        if (rows.size === 1) {
            if (cluster.length === 3) return MatchPattern.Line3;
            if (cluster.length === 4) return MatchPattern.Line4;
            return MatchPattern.Line5Plus;
        }

        if (cols.size === 1) {
            if (cluster.length === 3) return MatchPattern.Line3;
            if (cluster.length === 4) return MatchPattern.Line4;
            return MatchPattern.Line5Plus;
        }

        if (rows.size === 2 && cols.size === 2 && cluster.length === 4) {
            return MatchPattern.LShape;
        }

        if ((rows.size === 2 || cols.size === 2) && cluster.length === 5) {
            return MatchPattern.TShape;
        }

        if (rows.size >= 2 && cols.size >= 2) {
            return MatchPattern.Cross;
        }

        return MatchPattern.Line3;
    }

    getCellType(pos: CellPosition): CellType {
        return this.getCellTypeCallback(pos);
    }

    getCandyType(pos: CellPosition): number {
        return this.getCandyTypeCallback(pos);
    }
}