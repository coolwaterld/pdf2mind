import os
import json

json_path = '/home/coolwaterld/projects/pdf2mind/PDFExtractor/extracted_images/Software-Architecture-Patterns/Software-Architecture-Patterns_metadata.json'
html_path = '/home/coolwaterld/projects/pdf2mind/mind/2_features_cn.html'
html_dir = os.path.dirname(html_path)

with open(json_path, 'r') as f:
    data = json.load(f)

def check_paths(node):
    if 'background-image' in node:
        rel_path = node['background-image']
        abs_path = os.path.normpath(os.path.join(html_dir, rel_path))
        exists = os.path.exists(abs_path)
        print(f"Path: {rel_path} | Absolute: {abs_path} | Exists: {exists}")
        
    if 'children' in node:
        for child in node['children']:
            check_paths(child)

check_paths(data['data'])
