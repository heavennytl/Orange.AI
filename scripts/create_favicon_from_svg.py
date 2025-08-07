#!/usr/bin/env python3
"""
Orange.ai Favicon 生成器
基于现有的SVG文件生成不同尺寸的favicon文件
"""

import os
import sys
import subprocess
import shutil

# 项目路径
PROJECT_DIR = "/var/www/OrangeAI"
PUBLIC_DIR = os.path.join(PROJECT_DIR, "frontend", "public")
SVG_SOURCE = os.path.join(PUBLIC_DIR, "favicon.svg")


def check_dependencies():
    """检查依赖工具"""
    tools = ['convert', 'rsvg-convert']
    available_tools = []

    for tool in tools:
        if shutil.which(tool):
            available_tools.append(tool)

    return available_tools


def convert_svg_to_png(svg_path, output_path, size):
    """使用可用工具将SVG转换为PNG"""
    available_tools = check_dependencies()

    if 'rsvg-convert' in available_tools:
        # 使用 rsvg-convert (更好的SVG支持)
        cmd = [
            'rsvg-convert',
            '-w', str(size),
            '-h', str(size),
            '-o', output_path,
            svg_path
        ]
        try:
            subprocess.run(cmd, check=True, capture_output=True)
            return True
        except subprocess.CalledProcessError as e:
            print(f"rsvg-convert 失败: {e}")
            return False
    elif 'convert' in available_tools:
        # 使用 ImageMagick convert
        cmd = [
            'convert',
            '-background', 'transparent',
            '-size', f'{size}x{size}',
            svg_path,
            output_path
        ]
        try:
            subprocess.run(cmd, check=True, capture_output=True)
            return True
        except subprocess.CalledProcessError as e:
            print(f"ImageMagick convert 失败: {e}")
            return False
    else:
        return False


def generate_all_favicons():
    """生成所有尺寸的favicon文件"""
    print("🍊 开始基于SVG生成 Orange.ai Favicon 文件...")

    # 检查SVG源文件
    if not os.path.exists(SVG_SOURCE):
        print(f"❌ SVG源文件不存在: {SVG_SOURCE}")
        return False

    # 检查依赖
    available_tools = check_dependencies()
    if not available_tools:
        print("❌ 缺少必要的转换工具")
        print("请安装以下工具之一:")
        print("  Ubuntu/Debian: sudo apt-get install librsvg2-bin imagemagick")
        print("  CentOS/RHEL: sudo yum install librsvg2-tools ImageMagick")
        return False

    print(f"✅ 使用工具: {', '.join(available_tools)}")
    print(f"✅ SVG源文件: {SVG_SOURCE}")

    # 确保目录存在
    os.makedirs(PUBLIC_DIR, exist_ok=True)

    # 定义要生成的文件
    favicon_configs = [
        (16, "favicon-16x16.png"),
        (32, "favicon-32x32.png"),
        (180, "apple-touch-icon.png"),
        (192, "icon-192x192.png"),
        (512, "icon-512x512.png"),
    ]

    generated_files = []
    failed_files = []

    for size, filename in favicon_configs:
        print(f"生成 {filename} ({size}x{size})...")

        output_path = os.path.join(PUBLIC_DIR, filename)

        if convert_svg_to_png(SVG_SOURCE, output_path, size):
            generated_files.append(filename)
            print(f"✅ {filename} 生成完成")
        else:
            failed_files.append(filename)
            print(f"❌ {filename} 生成失败")

    # 生成 favicon.ico (使用32x32的PNG)
    print("生成 favicon.ico...")
    ico_source = os.path.join(PUBLIC_DIR, "favicon-32x32.png")
    ico_path = os.path.join(PUBLIC_DIR, "favicon.ico")

    if os.path.exists(ico_source):
        if 'convert' in available_tools:
            cmd = ['convert', ico_source, ico_path]
            try:
                subprocess.run(cmd, check=True, capture_output=True)
                generated_files.append("favicon.ico")
                print("✅ favicon.ico 生成完成")
            except subprocess.CalledProcessError:
                failed_files.append("favicon.ico")
                print("❌ favicon.ico 生成失败")
        else:
            # 如果没有convert，直接复制32x32的PNG作为ico
            shutil.copy2(ico_source, ico_path)
            generated_files.append("favicon.ico")
            print("✅ favicon.ico 生成完成 (复制自32x32 PNG)")
    else:
        failed_files.append("favicon.ico")
        print("❌ favicon.ico 生成失败 (缺少32x32源文件)")

    # 复制SVG文件作为favicon.svg
    svg_dest = os.path.join(PUBLIC_DIR, "favicon.svg")
    shutil.copy2(SVG_SOURCE, svg_dest)
    generated_files.append("favicon.svg")
    print("✅ favicon.svg 复制完成")

    print("\n🎉 Favicon生成完成！")
    print(f"文件位置: {PUBLIC_DIR}")

    if generated_files:
        print(f"\n✅ 成功生成的文件 ({len(generated_files)}):")
        for filename in generated_files:
            filepath = os.path.join(PUBLIC_DIR, filename)
            if os.path.exists(filepath):
                size = os.path.getsize(filepath)
                print(f"  ✓ {filename} ({size} bytes)")

    if failed_files:
        print(f"\n❌ 生成失败的文件 ({len(failed_files)}):")
        for filename in failed_files:
            print(f"  ✗ {filename}")

    if generated_files:
        print("\n📝 下一步操作:")
        print("1. 重启前端服务: "
              "sudo ./scripts/simple_service_manager.sh restart-frontend")
        print("2. 清除浏览器缓存")
        print("3. 刷新页面查看新的favicon")
        return True
    else:
        print("\n❌ 所有文件生成失败")
        return False


if __name__ == "__main__":
    try:
        success = generate_all_favicons()
        sys.exit(0 if success else 1)
    except Exception as e:
        print(f"❌ 生成失败: {e}")
        sys.exit(1)
