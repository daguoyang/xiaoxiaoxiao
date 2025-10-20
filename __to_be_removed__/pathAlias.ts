// Centralized path aliases for frequently used view node paths.
// This reduces path-string fingerprint without changing prefab names.

export const PathAlias = {
  challenge: {
    title: 'animNode/content/lb/title',
    targetContainer: 'animNode/content/target',
    toolBtn: (i: number) => `animNode/content/bg/toolBtn${i}`,
    toolBtnPromptLabel: (i: number) => `animNode/content/bg/toolBtn${i}/prompt/lbTool${i}`,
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
} as const;

export type PathAliasKey = keyof typeof PathAlias;

