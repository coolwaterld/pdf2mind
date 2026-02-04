# PDF2Mind - PDF转思维导图工具

这是一个基于jsMind的网页应用，用于将PDF文档转换为思维导图（Mind Map）。
~/projects/pdf2mind$ python -m http.server 8002
http://localhost:8002/mind/2_features_cn.html

才能访问"../PDFExtractor/extracted_images/Software-Architecture-Patterns/page_049_image_01.png"

npx browser-sync start --server --files "2_features_cn.html, 2_features.js,2_features.css" --index "2_features_cn.html"
http://localhost:3000/mind/2_features_cn.html


## 功能特性

- 打开和保存思维导图文件
- 编辑节点（添加、删除、修改）
- 自定义样式（字体、颜色、背景）
- 多种主题选择
- 节点展开/折叠控制
- 截图保存为PNG
- 右键上下文菜单

## 如何运行

1. 克隆或下载项目文件到本地
2. 在项目目录下运行本地服务器：
   ```bash
   python -m http.server 8000
   ```
3. 在浏览器中打开：`http://localhost:8000/2_features_cn.html`

## 如何更新菜单

菜单分为两个部分：左侧导航菜单和右键上下文菜单。

### 更新左侧导航菜单

左侧导航菜单在 `2_features_cn.html` 文件中的 `<div id="jsmind_nav">` 部分定义。要更新菜单：

1. 打开 `2_features_cn.html` 文件
2. 找到 `<div id="jsmind_nav">` 标签
3. 修改相应的 `<div>` 和 `<ol>` 结构：
   - `<div>Open</div>` - 文件操作菜单
   - `<div>Edit</div>` - 编辑操作菜单
   - `<div>Style</div>` - 样式设置菜单
   - `<div>Theme</div>` - 主题选择菜单
   - `<div>Adjusting</div>` - 节点调整菜单

4. 添加新的菜单项：
   ```html
   <li><button onclick="your_function();">新功能</button></li>
   ```

5. 如果需要添加新的菜单分组：
   ```html
   <div>新分组</div>
   <ol type="A">
       <li><button onclick="function1();">功能1</button></li>
       <li><button onclick="function2();">功能2</button></li>
   </ol>
   ```

### 更新右键上下文菜单

右键上下文菜单在 `2_features_cn.html` 文件中的 `<div id="context_menu">` 部分定义。要更新：

1. 打开 `2_features_cn.html` 文件
2. 找到 `<div id="context_menu" class="context-menu hidden" role="menu" aria-hidden="true">`
3. 添加或修改按钮：
   ```html
   <button class="context-menu-item" data-action="new_action">新操作</button>
   ```

4. 在 `2_features.js` 文件中添加相应的事件处理逻辑

### 注意事项

- 修改HTML后，需要刷新浏览器页面才能看到更改
- 如果添加了新的功能按钮，需要在 `2_features.js` 中实现对应的JavaScript函数
- 确保菜单项的onclick属性调用正确的函数名

## Text Style 颜色回填逻辑

`Text Style` 对话框中的颜色默认值由 `get_node_colors` 计算（见 `2_features.js:266`）。该逻辑的目标是：

- 优先使用节点数据里显式设置的颜色（`foreground-color` / `background-color`）。
- 若未设置，回退到主题（theme）定义的默认颜色。
- 避免选中态或悬停态影响取色结果。

核心流程：

1. 如果节点 `data` 里已有颜色，直接返回（未提供的一方使用默认值：前景 `#000000`，背景 `#ffffff`）。
2. 如果节点当前处于 `selected` 状态：
   - 创建一个“无选中态、无内联颜色”的克隆节点；
   - 将其隐藏后插入到 DOM；
   - 用 `getComputedStyle` 读取该克隆节点的主题默认色；
   - 移除克隆节点并返回结果。
3. 如果节点未选中，直接用原节点的 `getComputedStyle` 读取颜色。
4. 若背景色为空或 `transparent`，最终回退为 `#ffffff`。

这样可确保：当节点从未手动设置背景色时，首次打开对话框会显示 **theme 的默认背景色**，而不是选中态的高亮色。

## 数据格式

思维导图数据使用JSON格式，参考 `data_example.json` 文件的结构。主要包含：
- meta: 元数据（名称、作者、版本）
- format: 格式类型
- data: 节点树结构

## 依赖库

- jsMind: 思维导图核心库
- dom-to-image: 截图功能

## 开发说明

如需扩展功能，请修改相应的HTML、CSS和JavaScript文件。
