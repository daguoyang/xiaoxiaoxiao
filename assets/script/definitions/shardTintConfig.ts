import { Color } from 'cc';

// 配置：为特定棋子类型（type）着色碎片粒子，无需新增图片素材。
// 使用方法：把胡萝卜对应的 type（整数）填到映射里，颜色设为橙色。
// 例：{ 3: new Color(255, 140, 0, 255) }
// 注意：只会影响碎片粒子着色，不会改动蜂蜜罐或其它元素，除非它们也映射在这里。

export const SHARD_TINT_BY_TYPE: Record<number, Color> = {
  // 根据你的运行日志：胡萝卜 = type 4，蜂蜜罐 = type 3
  // 只给胡萝卜(4)上橙色，蜂蜜罐(3)保持默认黄色碎片
  4: new Color(255, 120, 0, 255), // 更偏橙的颜色，区别更明显
};

// 如需更换默认橙色，可统一修改此处颜色。
export const DEFAULT_ORANGE_COLOR = new Color(255, 140, 0, 255);
