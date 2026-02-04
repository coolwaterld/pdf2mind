import json

file_path = '/home/coolwaterld/projects/pdf2mind/PDFExtractor/extracted_images/Building.Micro-Frontends.2nd.2025.10/Building.Micro-Frontends.2nd.2025.10_metadata.json'

with open(file_path, 'r', encoding='utf-8') as f:
    data = json.load(f)

def count_non_figure_topics(node):
    count = 0
    # 检查当前节点是否是图片节点（带有 background-image）
    if 'background-image' in node:
        topic = node.get('topic', '')
        # 如果 topic 不包含 "Figure" (不分大小写)
        if 'Figure' not in topic:
            count += 1
            # print(f"Found: ID={node.get('id')}, Topic='{topic}'")
    
    if 'children' in node:
        for child in node['children']:
            count += count_non_figure_topics(child)
    return count

total = count_non_figure_topics(data['data'])
print(f"Total image nodes with topic not containing 'Figure': {total}")
