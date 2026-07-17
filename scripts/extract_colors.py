#!/usr/bin/env python3
""" ====================================================================
    WorkBuddy 主题取色器
    从参考图片提取主色调，输出可直接使用的 CSS 变量

    用法:
      python3 extract_colors.py <图片路径> [--count N]

    输出:
      一组 CSS 变量，可直接粘贴到 theme.css 的 :root 块中

    依赖:
      Pillow (pip install Pillow)
    ==================================================================== """
import sys
import json
import argparse

try:
    from PIL import Image
    from collections import Counter
except ImportError:
    print("错误: 需要安装 Pillow", file=sys.stderr)
    print("  pip install Pillow", file=sys.stderr)
    sys.exit(1)


def rgb_to_hex(rgb):
    """RGB 元组转 hex 字符串"""
    return "#{:02X}{:02X}{:02X}".format(*rgb)


def rgb_to_rgba(rgb, alpha):
    """RGB + alpha 转 rgba 字符串"""
    return "rgba({},{},{},{})".format(rgb[0], rgb[1], rgb[2], alpha)


def adjust_brightness(rgb, factor):
    """调整亮度: factor > 1 变亮, < 1 变暗"""
    r = min(255, max(0, int(rgb[0] * factor)))
    g = min(255, max(0, int(rgb[1] * factor)))
    b = min(255, max(0, int(rgb[2] * factor)))
    return (r, g, b)


def extract_palette(image_path, num_colors=6):
    """使用量化提取主色调"""
    img = Image.open(image_path)
    img = img.convert("RGB")

    # 缩小以加速
    img.thumbnail((200, 200))

    # 量化到指定颜色数
    quantized = img.quantize(colors=num_colors, method=Image.Quantize.MEDIANCUT)
    palette = quantized.getpalette()[:num_colors * 3]
    palette_rgb = [tuple(palette[i:i + 3]) for i in range(0, len(palette), 3)]

    # 按亮度排序
    palette_rgb.sort(key=lambda c: sum(c) / 3)

    return palette_rgb


def generate_css_variables(palette):
    """从色板生成完整的 CSS 变量集"""
    if len(palette) < 3:
        # 不够颜色，补充
        while len(palette) < 6:
            palette.append(palette[-1])

    darkest = palette[0]
    mid_dark = palette[1] if len(palette) > 1 else palette[0]
    mid = palette[len(palette) // 2] if len(palette) > 2 else palette[0]
    mid_light = palette[-2] if len(palette) > 3 else palette[0]
    lightest = palette[-1]

    # 生成衍生色
    bg = lightest
    surface = adjust_brightness(lightest, 0.96)
    card = adjust_brightness(lightest, 0.99)
    hover = adjust_brightness(mid_light, 0.92)
    active = adjust_brightness(mid_light, 0.85)

    border = adjust_brightness(mid, 0.70)
    border_s = adjust_brightness(mid, 0.85)

    text = darkest
    text2 = mid_dark
    text3 = adjust_brightness(mid_dark, 1.3)

    accent = mid
    accent_h = adjust_brightness(mid, 0.85)
    accent_s = adjust_brightness(mid, 1.4)

    # 阴影色
    shadow_rgb = darkest
    shadow = rgb_to_rgba(shadow_rgb, 0.07)
    shadow_s = rgb_to_rgba(shadow_rgb, 0.16)

    variables = {
        "--t-bg": rgb_to_hex(bg),
        "--t-surface": rgb_to_hex(surface),
        "--t-card": rgb_to_hex(card),
        "--t-hover": rgb_to_hex(hover),
        "--t-active": rgb_to_hex(active),
        "--t-border": rgb_to_hex(border),
        "--t-border-s": rgb_to_hex(border_s),
        "--t-text": rgb_to_hex(text),
        "--t-text2": rgb_to_hex(text2),
        "--t-text3": rgb_to_hex(text3),
        "--t-accent": rgb_to_hex(accent),
        "--t-accent-h": rgb_to_hex(accent_h),
        "--t-accent-s": rgb_to_hex(accent_s),
        "--t-link": rgb_to_hex(accent_h),
        "--t-green": rgb_to_hex(adjust_brightness(accent, 0.8)),
        "--t-warn": rgb_to_hex(adjust_brightness(accent, 1.1)),
        "--t-red": rgb_to_hex(adjust_brightness(accent, 0.7)),
        "--t-shadow": shadow,
        "--t-shadow-s": shadow_s,
    }

    return variables


def main():
    parser = argparse.ArgumentParser(description="WorkBuddy 主题取色器")
    parser.add_argument("image", help="参考图片路径")
    parser.add_argument("--count", type=int, default=6, help="提取颜色数量 (默认 6)")
    args = parser.parse_args()

    palette = extract_palette(args.image, args.count)
    variables = generate_css_variables(palette)

    print("/* ── 从图片提取的主题色 ── */")
    print(":root {")
    for name, value in variables.items():
        print(f"  {name:20s} {value};")
    print("}")

    # 同时输出 JSON 供程序化使用
    print("\n/* JSON 格式 (供程序化使用) */")
    print(json.dumps(variables, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
