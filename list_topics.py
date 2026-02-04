import json

file_path = '/home/coolwaterld/projects/pdf2mind/PDFExtractor/extracted_images/Building.Micro-Frontends.2nd.2025.10/Building.Micro-Frontends.2nd.2025.10_metadata.json'

with open(file_path, 'r', encoding='utf-8') as f:
    data = json.load(f)

def get_non_figure_topics(node):
    topics = []
    # 检查当前节点是否是图片节点（带有 background-image）
    if 'background-image' in node:
        topic = node.get('topic', '')
        if 'Figure' not in topic:
            topics.append((node.get('id'), topic))
    
    if 'children' in node:
        for child in node['children']:
            topics.extend(get_non_figure_topics(child))
    return topics

results = get_non_figure_topics(data['data'])
print(f"Total: {len(results)}")
for node_id, topic in results:
    print(f"- ID: {node_id} | Topic: '{topic}'")
