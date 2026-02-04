import os
import json

json_path = '/home/coolwaterld/projects/pdf2mind/PDFExtractor/extracted_images/Software-Architecture-Patterns/Software-Architecture-Patterns_metadata.json'
html_path = '/home/coolwaterld/projects/pdf2mind/mind/2_features_cn.html'
html_dir = os.path.dirname(html_path)

# Image base dir (absolute)
img_base_dir = '/home/coolwaterld/projects/pdf2mind/PDFExtractor/extracted_images/Software-Architecture-Patterns'

with open(json_path, 'r') as f:
    data = json.load(f)

def update_paths(node):
    if 'background-image' in node:
        img_name = os.path.basename(node['background-image'])
        img_absolute_path = os.path.normpath(os.path.join(img_base_dir, img_name))
        
        # Calculate relative path from HTML dir to image absolute path
        rel_path = os.path.relpath(img_absolute_path, html_dir)
        print(f"Old: {node['background-image']} -> New: {rel_path}")
        node['background-image'] = rel_path
        
    if 'children' in node:
        for child in node['children']:
            update_paths(child)

update_paths(data['data'])

with open(json_path, 'w') as f:
    json.dump(data, f, indent=4, ensure_ascii=False)
