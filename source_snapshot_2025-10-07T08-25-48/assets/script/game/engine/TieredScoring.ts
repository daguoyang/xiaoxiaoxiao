import { MatchPattern } from "./PlayfieldEngine";

export interface MatchData {
    size: number;
    pattern: MatchPattern;
}

export class TieredScoring {
    private baseValue: number = 60;

    calcScore(match: MatchData, comboLv: number): number {
        const expBonus = Math.pow(1.2, comboLv);
        const tierReward = this.getTier(comboLv);
        const accumulated = this.accumulate(match.size);
        const patternMul = this.getPatternMultiplier(match.pattern);

        return Math.floor((accumulated + tierReward) * expBonus * patternMul);
    }

    private getTier(lv: number): number {
        if (lv <= 2) return 0;
        if (lv <= 5) return 180;
        if (lv <= 10) return 450;
        return 900;
    }

    private accumulate(size: number): number {
        let sum = 0;
        for (let i = 0; i < size; i++) {
            sum += (i + 1) * this.baseValue;
        }
        return sum;
    }

    private getPatternMultiplier(pattern: MatchPattern): number {
        switch (pattern) {
            case MatchPattern.Line3:
                return 1.0;
            case MatchPattern.Line4:
                return 1.5;
            case MatchPattern.Line5Plus:
                return 2.5;
            case MatchPattern.LShape:
                return 2.0;
            case MatchPattern.TShape:
                return 2.2;
            case MatchPattern.Cross:
                return 3.0;
            default:
                return 1.0;
        }
    }

    calcChainBonus(chainLevel: number): number {
        if (chainLevel <= 1) return 1.0;
        return Math.pow(1.15, chainLevel);
    }
}