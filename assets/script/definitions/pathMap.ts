// Centralized view path aliases to reduce textual fingerprinting.
// Only used at runtime; no prefab/node renaming.

export const PathMap = {
  challenge: {
    title: 'animNode/content/lb/title',
    targetBox: 'animNode/content/target',
    toolBtn: (i: number) => `animNode/content/bg/toolBtn${i}`,
    toolPrompt: (i: number) => `animNode/content/bg/toolBtn${i}/prompt/lbTool${i}`,
  },
  home: {
    btnBar: 'bottom/btn',
    pageRoot: 'page',
    homeRoot: 'page/view/content/home',
    lifeLabel: 'page/view/content/home/top/life/lbLife',
    coinLabel: 'page/view/content/home/top/coin/lbCoin',
    lifeGroup: 'page/view/content/home/top/life',
    coinGroup: 'page/view/content/home/top/coin',
    head: 'page/view/content/home/top/head',
    localBtn: 'page/view/content/home/localBtn',
    scrollview: 'page/view/content/home/scrollview',
  },
  buy: {
    content: 'animNode/content/bg/scrollview/view/content',
    lbGold: 'animNode/content/top/lbGold',
  },
  setting: {
    lbName: 'lbName',
    lbHeart: 'animNode/content/p/lbHeart',
    content: 'scrollview/view/content',
    head: 'bg/head',
    btnSoundOff: 'bg/btnSound/off',
    btnMusicOff: 'bg/btnMusic/off',
    btnSoundOffAlt: 'animNode/content/btnSound/off',
    btnMusicOffAlt: 'animNode/content/btnMusic/off',
  }
} as const;

export type PathSection = keyof typeof PathMap;

