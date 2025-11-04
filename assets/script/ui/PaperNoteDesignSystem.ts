/**
 * Paper-Note 便签风设计系统
 * 完全脱离糖果/霓虹风格的设计规范
 */

import { Color } from 'cc';

/**
 * 设计 Token - 颜色系统
 */
export class PaperColors {
    // 主色调
    static readonly PAPER = new Color(255, 247, 237, 255);           // #FFF7ED 米白纸质
    static readonly STROKE = new Color(214, 191, 163, 255);          // #D6BFA3 描边色

    // 文字颜色
    static readonly TEXT_PRIMARY = new Color(20, 83, 45, 255);       // #14532D 主文字
    static readonly TEXT_SUB = new Color(107, 114, 128, 255);        // #6B7280 辅助文字

    // 强调色
    static readonly ACCENT_AMBER = new Color(245, 158, 11, 255);     // #F59E0B 琥珀色
    static readonly ACCENT_BLUE = new Color(37, 99, 235, 255);       // #2563EB 蓝色

    // 状态色
    static readonly OK_GREEN = new Color(16, 185, 129, 255);         // #10B981 确认绿

    // Chip 背景色
    static readonly CHIP_OFF_BG = new Color(241, 245, 249, 255);     // #F1F5F9 关闭背景
    static readonly CHIP_ON_BG = new Color(236, 253, 245, 255);      // #ECFDF5 开启背景
    static readonly CHIP_OFF_BORDER = new Color(203, 213, 225, 255); // #CBD5E1 关闭描边

    // 按钮颜色
    static readonly BTN_PRIMARY_BG = new Color(220, 252, 231, 255);  // #DCFCE7 主按钮背景
    static readonly BTN_PRIMARY_BORDER = PaperColors.TEXT_PRIMARY;   // 主按钮描边
    static readonly BTN_SECONDARY_BG = new Color(255, 255, 255, 0);  // 次按钮背景（透明）

    // 关闭按钮
    static readonly CLOSE_BTN_BG = new Color(17, 24, 39, 153);       // rgba(17,24,39,0.6)
    static readonly CLOSE_BTN_TEXT = new Color(255, 255, 255, 255);  // 白色
}

/**
 * 设计 Token - 尺寸系统
 */
export class PaperSizes {
    // 圆角
    static readonly RADIUS_PANEL = 20;   // 面板圆角
    static readonly RADIUS_BUTTON = 24;  // 按钮圆角
    static readonly RADIUS_CHIP = 18;    // Chip 圆角

    // 按钮
    static readonly BUTTON_HEIGHT = 48;
    static readonly BUTTON_PADDING_X = 20;

    // Chip
    static readonly CHIP_WIDTH = 112;
    static readonly CHIP_HEIGHT = 36;

    // 关闭按钮
    static readonly CLOSE_BTN_SIZE = 32;
    static readonly CLOSE_BTN_OFFSET = -8; // 外悬偏移

    // 间距
    static readonly SPACING_SM = 8;
    static readonly SPACING_MD = 12;
    static readonly SPACING_LG = 14;
    static readonly SPACING_XL = 20;

    // 内边距
    static readonly PADDING_SM = 12;
    static readonly PADDING_MD = 20;
    static readonly PADDING_LG = 24;
}

/**
 * 设计 Token - 字体系统
 */
export class PaperFonts {
    static readonly FONT_FAMILY = 'PingFang SC';

    // 字号
    static readonly SIZE_TITLE = 34;      // 标题
    static readonly SIZE_SUBTITLE = 16;   // 副标题
    static readonly SIZE_BODY = 14;       // 正文
    static readonly SIZE_CAPTION = 12;    // 说明文字

    // 字重（通过 isBold 控制）
    static readonly WEIGHT_SEMIBOLD = true;  // 半粗体（标题用）
    static readonly WEIGHT_REGULAR = false;  // 常规（正文用）
}

/**
 * 设计 Token - 阴影系统
 */
export class PaperShadows {
    // 阴影参数: 0 8 24 rgba(79,59,35,0.22)
    static readonly SHADOW_OFFSET_X = 0;
    static readonly SHADOW_OFFSET_Y = 8;
    static readonly SHADOW_BLUR = 24;
    static readonly SHADOW_COLOR = new Color(79, 59, 35, 56); // alpha = 255 * 0.22 ≈ 56
}

/**
 * 9-Slice 资源路径
 */
export class PaperAssets {
    static readonly PANEL_9SLICE = 'ui/common/panel_paper_9';      // 面板背景
    static readonly BUTTON_9SLICE = 'ui/common/btn_outline_9';     // 按钮描边
    static readonly DIVIDER = 'ui/common/divider_1px';             // 分割线（可选）
}

/**
 * 动画参数
 */
export class PaperAnimations {
    // 弹窗入场动画
    static readonly MODAL_ENTER_DURATION = 0.2;  // 200ms
    static readonly MODAL_ENTER_OFFSET_Y = 24;   // 从下往上偏移
    static readonly MODAL_ENTER_FROM_ALPHA = 0;
    static readonly MODAL_ENTER_TO_ALPHA = 1;

    // 主按钮发光动画
    static readonly BUTTON_GLOW_DURATION = 1.8;  // 1.8s 循环
}

/**
 * 屏幕宽度比例
 */
export class PaperLayout {
    static readonly MODAL_WIDTH_RATIO_PREFERENCES = 0.84;  // 设置弹窗宽度
    static readonly MODAL_WIDTH_RATIO_STAGE_INTRO = 0.88;  // 关卡开始弹窗宽度
}
