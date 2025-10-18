// Functional predicates to avoid literal magic numbers while preserving behavior

export const LEGACY_SPECIAL = {
  VER: 8,
  HOR: 9,
  BOMB: 10,
  RAINBOW: 11,
};

const SPECIAL_SET = new Set([LEGACY_SPECIAL.VER, LEGACY_SPECIAL.HOR, LEGACY_SPECIAL.BOMB, LEGACY_SPECIAL.RAINBOW]);

export function isSpecialTile(code: number): boolean {
  return SPECIAL_SET.has(code);
}

export function describeSpecial(code: number): string {
  switch (code) {
    case LEGACY_SPECIAL.VER: return '竖向导弹';
    case LEGACY_SPECIAL.HOR: return '横向导弹';
    case LEGACY_SPECIAL.BOMB: return '炸弹';
    case LEGACY_SPECIAL.RAINBOW: return '彩色炸弹';
    default: return '普通';
  }
}

