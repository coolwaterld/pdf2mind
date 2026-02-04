#!/usr/bin/env python3
"""
PDF图片提取工具
从PDF文件中提取所有图片，并按书名组织保存
"""

import os
import sys
import json
from pathlib import Path
from typing import List, Tuple, Dict, Any
from PIL import Image

try:
    import fitz  # PyMuPDF
except ImportError:
    print("错误: 未安装必要的库。请运行: pip install PyMuPDF")
    sys.exit(1)


def extract_toc_from_pdf(pdf_document) -> List[Tuple[str, int, int]]:
    """
    从PDF中提取目录/索引信息
    
    Args:
        pdf_document: PDF文档对象
        
    Returns:
        目录条目列表，每项为 (标题, 页码, 级别) 元组
    """
    toc_items = []
    
    try:
        # 获取PDF的目录结构
        toc = pdf_document.get_toc()
        
        for item in toc:
            # item 格式: [level, title, page_number, ...]
            # level: 标题级别（1=一级，2=二级等）
            # title: 标题文本
            # page_number: 页码（0-based）
            if len(item) >= 3:
                level = item[0]
                title = item[1]
                page_num = item[2]
                
                # 转换为1-based页码（显示给用户）
                toc_items.append((title, page_num + 1, level))
    except:
        pass
    
    return toc_items


def find_section_for_page(page_num: int, toc_items: List[Tuple[str, int, int]]) -> str:
    """
    根据页码找出该页属于哪个目录/索引，返回完整的路径（一级 + 二级）
    
    Args:
        page_num: 页码（1-based）
        toc_items: 目录项列表 (标题, 页码, 级别)
        
    Returns:
        所属的目录路径，格式为"一级目录/二级目录"，如果未找到返回"未分类"
    """
    if not toc_items:
        return "未分类"
    
    # 找到小于等于当前页的最大页码的一级和二级目录
    current_section = "未分类"
    current_subsection = None
    
    for title, toc_page, level in toc_items:
        if toc_page <= page_num:
            if level == 1:
                # 发现一级目录
                current_section = title
                current_subsection = None  # 重置二级目录
            elif level == 2 and current_section != "未分类":
                # 发现二级目录，且在某个一级目录下
                current_subsection = title
        elif level == 1 and toc_page > page_num:
            # 已经超过当前页的下一个一级目录，停止查找
            break
    
    # 构建完整路径
    if current_subsection:
        return f"{current_section}/{current_subsection}"
    else:
        return current_section


def format_toc_for_display(toc_items: List[Tuple[str, int, int]]) -> str:
    """
    格式化目录信息用于显示
    
    Args:
        toc_items: 目录项列表 (标题, 页码, 级别)
        
    Returns:
        格式化的目录字符串
    """
    if not toc_items:
        return "无目录信息"
    
    result = []
    for title, page_num, level in toc_items:
        # 根据级别添加缩进
        indent = "  " * (level - 1)
        result.append(f"{indent}• {title} ... 第 {page_num} 页")
    
    return "\n".join(result)


def extract_figure_titles_from_page(page) -> dict:
    """
    从页面中提取图片标题
    
    Args:
        page: PDF页面对象
        
    Returns:
        图片索引映射到标题的字典
    """
    figure_titles = {}
    
    try:
        # 获取页面中的所有文本块
        blocks = page.get_text('blocks')
        
        # 寻找包含"Figure"的文本块作为标题
        for i, block in enumerate(blocks):
            if len(block) >= 5 and isinstance(block[4], str):
                text = block[4].strip()
                # 检查是否是Figure标题
                if text.startswith('Figure'):
                    # 存储标题信息
                    if not figure_titles:
                        # 第一个Figure作为这页的图片标题
                        figure_titles[0] = text
                    else:
                        # 如果已有标题，存储为第二个等
                        figure_titles[len(figure_titles)] = text
    except:
        pass
    
    return figure_titles


def extract_images_from_pdf(pdf_path: str, book_name: str, base_output_dir: str) -> int:
    """
    从PDF文件中提取所有图片，并记录标题和位置
    """
    # 验证PDF文件是否存在
    if not os.path.exists(pdf_path):
        print(f"错误: PDF文件不存在 - {pdf_path}")
        return 0
    
    # 创建以书名命名的输出目录
    output_dir = os.path.join(base_output_dir, book_name)
    Path(output_dir).mkdir(parents=True, exist_ok=True)
    
    # 计算相对于 HTML 文件的路径
    # 假设 HTML 在 /mind 目录下，项目根目录为 .
    # 图片在 /PDFExtractor/extracted_images/{book_name}/
    # 相对路径为 ../PDFExtractor/extracted_images/{book_name}/
    rel_base_path = f"../PDFExtractor/extracted_images/{book_name}"

    print(f"\n{'='*60}")
    print(f"书籍: {book_name}")
    print(f"PDF文件: {pdf_path}")
    print(f"输出目录: {output_dir}")
    print('='*60)
    
    # 打开PDF文件
    try:
        pdf_document = fitz.open(pdf_path)
    except Exception as e:
        print(f"错误: 无法打开PDF文件 - {e}")
        return 0
    
    # 提取目录信息
    toc_items = extract_toc_from_pdf(pdf_document)
    
    # 初始化 JSON 结构
    root = {
        "id": "root",
        "topic": book_name,
        "expanded": True,
        "children": []
    }
    
    # 用于构建树的堆栈
    # 存储 (level, node)
    stack = [(0, root)]
    
    # 按页码存储节点的字典，用于将图片分配到最近的目录节点
    page_nodes = {}
    
    # 建立目录树结构
    if toc_items:
        for title, page_num, level in toc_items:
            node_id = f"p{page_num}_l{level}_{title.replace(' ', '_')[:20]}"
            node = {
                "id": node_id,
                "topic": title,
                "expanded": True,
                "children": []
            }
            
            while stack and stack[-1][0] >= level:
                stack.pop()
            
            if stack:
                stack[-1][1]["children"].append(node)
                stack.append((level, node))
                page_nodes[page_num] = node
    
    image_count = 0
    json_image_count = 0
    total_pages = pdf_document.page_count
    metadata_records = []
    
    # 遍历每一页提取图片
    for page_num in range(total_pages):
        page = pdf_document[page_num]
        image_list = page.get_images()
        
        if image_list:
            figure_titles = extract_figure_titles_from_page(page)
            
            # 找到当前页所属的节点
            target_node = root
            # 寻找小于等于当前页码的最接近的一个 TOC 节点
            if toc_items:
                for toc_title, toc_page, toc_level in reversed(toc_items):
                    if toc_page <= page_num + 1:
                        # 找到该页码对应的节点
                        node_id = f"p{toc_page}_l{toc_level}_{toc_title.replace(' ', '_')[:20]}"
                        # 我们需要从树中找到这个节点，或者简单地在 page_nodes 中查找
                        target_node = page_nodes.get(toc_page, root)
                        break

            for img_index, img in enumerate(image_list):
                try:
                    xref = img[0]
                    pix = fitz.Pixmap(pdf_document, xref)
                    
                    filename = f"page_{page_num + 1:03d}_image_{img_index + 1:02d}.png"
                    filepath = os.path.join(output_dir, filename)
                    pix.save(filepath)
                    
                    # 获取真实尺寸并计算 50% 缩放
                    with Image.open(filepath) as pil_img:
                        w, h = pil_img.size
                        scaled_w = str(int(w * 0.5))
                        scaled_h = str(int(h * 0.5))
                    
                    # 获取图片标题
                    title = figure_titles.get(img_index)
                    
                    # 记录到 metadata_records (TXT 使用，包含所有图片)
                    section = find_section_for_page(page_num + 1, toc_items)
                    record_title = title if title else "无标题"
                    metadata_records.append(f"{filename} | Page {page_num + 1} | {section} | {record_title}")
                    image_count += 1

                    # 构建 JSON 图片节点 (仅包含有标题的)
                    if title:
                        img_node = {
                            "id": f"img_p{page_num+1}_{img_index+1}",
                            "topic": title,
                            "background-image": f"{rel_base_path}/{filename}",
                            "width": scaled_w,
                            "height": scaled_h,
                            "foreground-color": "#000000"
                        }
                        target_node["children"].append(img_node)
                        json_image_count += 1
                        print(f"  ✓ 已保存且加入JSON: {filename} ({w}x{h} -> {scaled_w}x{scaled_h})")
                    else:
                        print(f"  ○ 已保存但忽略(JSON无标题): {filename}")
                    
                except Exception as e:
                    print(f"  ✗ 提取图片失败: {e}")

    # 保存 JSON 元数据
    json_metadata = {
        "meta": {
            "name": book_name,
            "author": "PDFExtractor",
            "version": "1.0"
        },
        "format": "node_tree",
        "data": root
    }
    
    json_path = os.path.join(output_dir, f"{book_name}_metadata.json")
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(json_metadata, f, indent=4, ensure_ascii=False)
    
    print(f"\n元数据 (JSON) 已保存到: {json_path}")
    
    # 兼容旧逻辑，保存 TXT 元数据
    metadata_file = os.path.join(output_dir, f"{book_name}_metadata.txt")
    try:
        with open(metadata_file, 'w', encoding='utf-8') as f:
            f.write(f"书籍: {book_name}\n")
            f.write(f"PDF文件: {pdf_path}\n")
            f.write(f"总页数: {total_pages}\n")
            f.write(f"提取总图片数: {image_count}\n")
            f.write(f"加入JSON图片数: {json_image_count}\n")
            f.write("="*80 + "\n\n")
            
            # 保存目录信息
            f.write("【 目录/索引 】\n")
            f.write("="*80 + "\n")
            if toc_items:
                for toc_title, toc_page, toc_level in toc_items:
                    indent = "  " * (toc_level - 1)
                    f.write(f"{indent}• {toc_title} ... 第 {toc_page} 页\n")
            else:
                f.write("无目录信息\n")
            
            f.write("\n" + "="*80 + "\n\n")
            
            # 保存图片信息
            f.write("【 提取的图片 (全部) 】\n")
            f.write("="*80 + "\n")
            f.write("图片名称 | 页码 | 所属目录 | 标题\n")
            f.write("="*80 + "\n")
            for record in metadata_records:
                f.write(record + "\n")
        
        print(f"\n文本元数据已同步到: {metadata_file}")
    except Exception as e:
        print(f"警告: 无法保存元数据文件 - {e}")
    
    pdf_document.close()
    return image_count


def extract_book_name_from_pdf(pdf_path: str) -> str:
    """
    从PDF文件路径提取书名
    去掉.pdf扩展名，保留文件名
    
    Args:
        pdf_path: PDF文件路径
        
    Returns:
        书名
    """
    # 获取文件名（不含路径）
    filename = os.path.basename(pdf_path)
    # 去掉.pdf扩展名
    if filename.lower().endswith('.pdf'):
        return filename[:-4]
    return filename


def main():
    """主函数"""
    # 默认参数
    base_output_dir = "./extracted_images"
    
    # 支持命令行参数或交互输入
    pdf_files = []  # (pdf_path, book_name) 元组列表
    
    if len(sys.argv) > 1:
        # 命令行参数模式：支持单个PDF路径或 pdf文件 + 书名 的组合
        i = 1
        while i < len(sys.argv):
            pdf_path = sys.argv[i]
            
            # 检查是否提供了书名（下一个参数是否不以.pdf结尾）
            if i + 1 < len(sys.argv) and not sys.argv[i + 1].lower().endswith('.pdf'):
                book_name = sys.argv[i + 1]
                i += 2
            else:
                # 自动从PDF文件名提取书名
                book_name = extract_book_name_from_pdf(pdf_path)
                i += 1
            
            pdf_files.append((pdf_path, book_name))
    else:
        # 交互模式
        print("="*60)
        print("PDF 图片提取工具 (支持多文件)")
        print("="*60)
        print("\n请输入PDF文件信息")
        print("方式1: 仅输入PDF路径（自动使用文件名作为书名）")
        print("方式2: 输入'done'结束\n")
        
        while True:
            pdf_path = input("PDF文件路径 (或输入'done'结束): ").strip()
            if pdf_path.lower() == 'done' or pdf_path == '':
                break
            
            # 自动从PDF文件名提取书名
            book_name = extract_book_name_from_pdf(pdf_path)
            print(f"书籍名称: {book_name}")
            
            pdf_files.append((pdf_path, book_name))
            print()
    
    if not pdf_files:
        # 使用默认示例
        print("未指定文件，使用默认示例...")
        pdf_files = [("./test/Software-Architecture-Patterns.pdf", "Software-Architecture-Patterns")]
    
    # 处理每个PDF文件
    total_images = 0
    processed_files = []
    
    for pdf_path, book_name in pdf_files:
        image_count = extract_images_from_pdf(pdf_path, book_name, base_output_dir)
        total_images += image_count
        if image_count > 0:
            processed_files.append((book_name, image_count))
    
    # 打印总结
    print("\n" + "="*60)
    print("提取完成！")
    print("="*60)
    if processed_files:
        for book_name, count in processed_files:
            print(f"✓ {book_name}: {count} 张图片")
    print(f"\n总计: {total_images} 张图片")
    print(f"根目录: {os.path.abspath(base_output_dir)}")
    print("="*60)


if __name__ == "__main__":
    main()
