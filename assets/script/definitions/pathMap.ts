// Centralized view path aliases to reduce textual fingerprinting.
// Only used at runtime; no prefab/node renaming.

export const PathMap = {
  common: {
    animNode: 'animNode',
  },
  challenge: {
    title: 'animNode/content/lb/title',
    targetBox: 'animNode/content/target',
    toolBtn: (i: number) => `animNode/content/bg/toolBtn${i}`,
    toolPrompt: (i: number) => `animNode/content/bg/toolBtn${i}/prompt/lbTool${i}`,
  },
  loading: {
    lbPro: 'lbPro',
    spPro: 'spPro',
  },
  tips: {
    label: 'animNode/lb',
  },
  rank: {
    scroll: 'rankScroll',
  },
  rankItem: {
    head: 'head',
    lbName: 'lbName',
    lbRank: 'lbRank',
    lbLevel: 'lbLevel',
    lbBei: 'lbBei',
  },
  rocket: {
    down: 'down',
    up: 'up',
    left: 'left',
    right: 'right',
  },
  mapItem: {
    local: 'local',
  },
  gameView: {
    gridManager: 'center/gridManager',
    gridNode: 'center/gridNode',
    effNode: 'center/effNode',
    targetBg: 'top/content/targetBg',
    target1: 'top/target1',
    target2: 'top/target2',
    lbStep: 'top/lbStep',
    spPro: 'top/probg/spPro',
    star: 'top/star',
    lbTool: (i: number) => `bottom/proppenal/tool${i}/prompt/lbTool${i}`,
    addBtn: (i: number) => `bottom/proppenal/tool${i}/addBtn${i}`,
    headAvatar: 'top/head6',
  },
  result: {
    animNode: 'animNode',
    star: 'animNode/win/star',
    winRoot: 'animNode/win',
    loseRoot: 'animNode/lose',
    winContinueBtn: 'animNode/win/continueBtn',
    loseContinueBtn: 'animNode/lose/continueBtn',
    winNextBtn: 'animNode/win/nextBtn',
    loseNextBtn: 'animNode/lose/nextBtn',
    winCloseBtn: 'animNode/win/guanbiBtn',
    loseCloseBtn: 'animNode/lose/guanbiBtn',
    winTarget: 'animNode/win/target',
    winBg: 'animNode/win/bg',
    loseBg: 'animNode/lose/bg',
  },
  scene: {
    canvas: 'Canvas',
    map: 'map',
    view: 'view',
    tips: 'tips',
    marquee: 'marquee',
    toast: 'toast',
    network: 'network',
  },
  homeButtons: {
    shop: 'shopBtn',
    rank: 'rankBtn',
    home: 'homeBtn',
    share: 'shareBtn',
    setting: 'settingBtn',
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
