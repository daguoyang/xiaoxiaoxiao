import { Node } from 'cc';

// Logical→actual child-name mapping. Adjust values only when prefab names change.
export const NodeAlias = {
  tileIcon: 'icon',
  powerTools: 'tools',
  labelSlot: 'lb',
  okMark: 'ok',
  tickMark: 'gou',
  selectOn: 's',
  selectAlt: 's1',
  moveParticle: 'move',
  addMark: 'add',
  levelLabel: 'lv',
  subLayerA: 'a',
  singleBorder: 'single',
  cornerBorder: 'corner',
  normalMark: 'n',
  typePrefix: 'Match',
  altTypePrefix: 'Tool',
};

export function getChild(node: Node, logicalName: keyof typeof NodeAlias): Node | null {
  const actual = NodeAlias[logicalName];
  return actual ? node.getChildByName(actual) : null;
}

export function buildTypeSpriteName(type: number): string {
  return `${NodeAlias.typePrefix}${type}`;
}
