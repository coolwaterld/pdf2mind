var _jm = null;
var contextMenu = null;
var contextMenuNodeId = null;
var imageTargetNodeId = null;
var fontDialog = null;
var fontDialogBackdrop = null;
var fontDialogSelect = null;
var fontDialogApply = null;
var fontDialogCancel = null;
var fontDialogNodeId = null;
var styleDialog = null;
var styleDialogBackdrop = null;
var styleDialogFont = null;
var styleDialogSize = null;
var styleDialogColor = null;
var styleDialogBg = null;
var styleDialogApply = null;
var styleDialogCancel = null;
var styleDialogNodeId = null;

function is_root_node(nodeid) {
    if (!_jm) {
        return false;
    }
    var root = _jm.get_root();
    return root && root.id === nodeid;
}

function add_node_to(nodeid) {
    var parent_node = _jm.get_node(nodeid);
    if (!parent_node) {
        prompt_info('please select a node first.');
        return;
    }
    var new_id = jsMind.util.uuid.newid();
    var topic = '* Node_' + new_id.substr(new_id.length - 6) + ' *';
    _jm.add_node(parent_node, new_id, topic);
}



function add_image_node_to(nodeid) {
    if (!imageChooser) {
        imageChooser = document.getElementById('image-chooser');
    }
    if (!imageChooser) {
        prompt_info('image chooser not found');
        return;
    }
    if (!nodeid) {
        prompt_info('please select a node first.');
        return;
    }
    var parent_node = _jm.get_node(nodeid);
    if (!parent_node) {
        prompt_info('please select a node first.');
        return;
    }

    imageTargetNodeId = nodeid;
    imageChooser.value = '';
    imageChooser.focus();
    imageChooser.click();
}

function toggle_node_by_id(nodeid) {
    if (!nodeid) {
        prompt_info('please select a node first.');
        return;
    }
    _jm.toggle_node(nodeid);
}

function expand_node_by_id(nodeid) {
    if (!nodeid) {
        prompt_info('please select a node first.');
        return;
    }
    _jm.expand_node(nodeid);
}

function collapse_node_by_id(nodeid) {
    if (!nodeid) {
        prompt_info('please select a node first.');
        return;
    }
    _jm.collapse_node(nodeid);
}

function remove_node_by_id(nodeid) {
    if (!nodeid) {
        prompt_info('please select a node first.');
        return;
    }
    if (is_root_node(nodeid)) {
        prompt_info('can not remove root node');
        return;
    }
    _jm.remove_node(nodeid);
}

function hide_context_menu() {
    if (!contextMenu) {
        return;
    }
    contextMenu.classList.add('hidden');
    contextMenu.setAttribute('aria-hidden', 'true');
    contextMenuNodeId = null;
}

function show_context_menu(x, y, nodeid) {
    if (!contextMenu) {
        return;
    }
    contextMenuNodeId = nodeid;

    var removeButton = contextMenu.querySelector('[data-action="remove"]');
    if (removeButton) {
        removeButton.disabled = is_root_node(nodeid);
    }

    contextMenu.style.left = x + 'px';
    contextMenu.style.top = y + 'px';
    contextMenu.classList.remove('hidden');
    contextMenu.setAttribute('aria-hidden', 'false');

    var rect = contextMenu.getBoundingClientRect();
    var maxX = window.innerWidth - rect.width - 8;
    var maxY = window.innerHeight - rect.height - 8;
    var nextX = Math.min(x, Math.max(8, maxX));
    var nextY = Math.min(y, Math.max(8, maxY));
    contextMenu.style.left = nextX + 'px';
    contextMenu.style.top = nextY + 'px';
}

function init_context_menu() {
    contextMenu = document.getElementById('context_menu');
    if (!contextMenu) {
        return;
    }
    var container = document.getElementById('jsmind_container');
    if (!container) {
        return;
    }

    container.addEventListener('contextmenu', function (event) {
        var target = event.target;
        var nodeEl = target ? target.closest('jmnode') : null;
        if (!nodeEl) {
            hide_context_menu();
            return;
        }
        event.preventDefault();
        var nodeid = nodeEl.getAttribute('nodeid');
        if (nodeid) {
            _jm.select_node(nodeid);
            show_context_menu(event.clientX, event.clientY, nodeid);
        }
    });

    document.addEventListener('click', function (event) {
        if (!contextMenu.contains(event.target)) {
            hide_context_menu();
        }
    });

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
            hide_context_menu();
        }
    });

    contextMenu.addEventListener('click', function (event) {
        var item = event.target.closest('[data-action]');
        if (!item || item.disabled) {
            return;
        }
        var action = item.getAttribute('data-action');
        var nodeid = contextMenuNodeId || get_selected_nodeid();
        if (!nodeid) {
            return;
        }
        if (action === 'add') {
            add_node_to(nodeid);
        } else if (action === 'remove') {
            remove_node_by_id(nodeid);
        } else if (action === 'toggle') {
            toggle_node_by_id(nodeid);
        } else if (action === 'expand') {
            expand_node_by_id(nodeid);
        } else if (action === 'collapse') {
            collapse_node_by_id(nodeid);
        } else if (action === 'addImage') {
            add_image_node_to(nodeid);
        } else if (action === 'style') {
            if (!styleDialog) {
                init_style_dialog();
            }
            if (styleDialog && styleDialogBackdrop && styleDialogFont) {
                show_style_dialog(nodeid);
            }
        }
        hide_context_menu();
    });
}

function get_node_font_size(nodeid) {
    var node = _jm ? _jm.get_node(nodeid) : null;
    if (node && node.data && node.data['font-size']) {
        var dataSize = parseInt(node.data['font-size'], 10);
        if (Number.isFinite(dataSize) && dataSize > 0) {
            return dataSize;
        }
    }
    var nodeEl = document.querySelector('jmnode[nodeid="' + nodeid + '"]');
    if (nodeEl) {
        var size = parseInt(window.getComputedStyle(nodeEl).fontSize, 10);
        if (Number.isFinite(size) && size > 0) {
            return size;
        }
    }
    return 28;
}

function apply_font_size(nodeid, size) {
    if (!_jm) {
        return;
    }
    var applied = false;
    if (typeof _jm.set_node_font_style === 'function') {
        _jm.set_node_font_style(nodeid, size);
        applied = true;
    }
    if (typeof _jm.set_node_style === 'function') {
        _jm.set_node_style(nodeid, { 'font-size': size });
        applied = true;
    }
    var nodeEl = document.querySelector('jmnode[nodeid="' + nodeid + '"]');
    if (nodeEl) {
        nodeEl.style.fontSize = size + 'px';
        applied = true;
    }
    var node = _jm.get_node(nodeid);
    if (node) {
        node.data = node.data || {};
        node.data['font-size'] = size;
    }
    if (!applied) {
        prompt_info('无法设置字号');
    }
}

function get_node_font_family(nodeid) {
    var node = _jm ? _jm.get_node(nodeid) : null;
    if (node && node.data && node.data['font-family']) {
        return node.data['font-family'];
    }
    var nodeEl = document.querySelector('jmnode[nodeid="' + nodeid + '"]');
    if (nodeEl) {
        var family = window.getComputedStyle(nodeEl).fontFamily || 'sans-serif';
        return normalize_font_family(family);
    }
    return 'sans-serif';
}

function get_node_colors(nodeid) {
    var node = _jm ? _jm.get_node(nodeid) : null;
    if (node && node.data) {
        var fg = node.data['foreground-color'];
        var bg = node.data['background-color'];
        if (fg || bg) {
            return { fg: fg || '#000000', bg: bg || '#ffffff' };
        }
    }
    var nodeEl = document.querySelector('jmnode[nodeid="' + nodeid + '"]');
    if (nodeEl) {
        if (nodeEl.classList.contains('selected')) {
            var probe = nodeEl.cloneNode(false);
            probe.classList.remove('selected');
            probe.style.backgroundColor = '';
            probe.style.color = '';
            probe.style.position = 'absolute';
            probe.style.visibility = 'hidden';
            probe.style.pointerEvents = 'none';
            probe.style.left = '-9999px';
            var parent = nodeEl.parentNode || document.body;
            parent.appendChild(probe);
            var probeStyle = window.getComputedStyle(probe);
            var probeFg = normalize_color(probeStyle.color) || '#000000';
            var probeBg = normalize_color(probeStyle.backgroundColor);
            if (!probeBg || probeBg === 'transparent') {
                probeBg = '#ffffff';
            }
            parent.removeChild(probe);
            return { fg: probeFg, bg: probeBg };
        }
        var style = window.getComputedStyle(nodeEl);
        var fg = normalize_color(style.color) || '#000000';
        var bg = normalize_color(style.backgroundColor);
        if (!bg || bg === 'transparent') {
            bg = '#ffffff';
        }
        return { fg: fg, bg: bg };
    }
    return { fg: '#000000', bg: '#ffffff' };
}

function normalize_color(value) {
    if (!value) {
        return '';
    }
    if (value === 'transparent') {
        return 'transparent';
    }
    if (value[0] === '#') {
        return value;
    }
    var match = value.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!match) {
        return value;
    }
    var r = parseInt(match[1], 10).toString(16).padStart(2, '0');
    var g = parseInt(match[2], 10).toString(16).padStart(2, '0');
    var b = parseInt(match[3], 10).toString(16).padStart(2, '0');
    return '#' + r + g + b;
}

function normalize_font_family(value) {
    if (!value) {
        return 'sans-serif';
    }
    var first = value.split(',')[0].trim();
    return first.replace(/^['"]|['"]$/g, '');
}

function apply_node_style(nodeid, fontFamily, color, background) {
    var applied = false;
    if (typeof _jm.set_node_color === 'function') {
        _jm.set_node_color(nodeid, background || null, color || null);
        applied = true;
    }
    var nodeEl = document.querySelector('jmnode[nodeid="' + nodeid + '"]');
    if (nodeEl) {
        if (fontFamily) {
            nodeEl.style.fontFamily = fontFamily;
        }
        if (color) {
            nodeEl.style.color = color;
        }
        if (background) {
            nodeEl.style.backgroundColor = background;
        }
        applied = true;
    }
    var node = _jm.get_node(nodeid);
    if (node) {
        node.data = node.data || {};
        if (fontFamily) {
            node.data['font-family'] = fontFamily;
        }
        if (color) {
            node.data['foreground-color'] = color;
        }
        if (background) {
            node.data['background-color'] = background;
        }
    }
    if (!applied) {
        prompt_info('无法设置样式');
    }
}

function ensure_font_option(size) {
    if (!fontDialogSelect) {
        return;
    }
    var existing = fontDialogSelect.querySelector('option[value="' + size + '"]');
    if (!existing) {
        var opt = document.createElement('option');
        opt.value = String(size);
        opt.textContent = String(size);
        opt.setAttribute('data-temp', '1');
        fontDialogSelect.appendChild(opt);
    }
}

function clear_temp_font_options() {
    if (!fontDialogSelect) {
        return;
    }
    var temps = fontDialogSelect.querySelectorAll('option[data-temp="1"]');
    temps.forEach(function (opt) {
        opt.remove();
    });
}

function show_font_dialog(nodeid) {
    if (!fontDialog || !fontDialogBackdrop || !fontDialogSelect) {
        return;
    }
    fontDialogNodeId = nodeid;
    clear_temp_font_options();
    var currentSize = get_node_font_size(nodeid);
    ensure_font_option(currentSize);
    fontDialogSelect.value = String(currentSize);
    fontDialogBackdrop.classList.remove('hidden');
    fontDialog.classList.remove('hidden');
    fontDialogBackdrop.setAttribute('aria-hidden', 'false');
    fontDialog.setAttribute('aria-hidden', 'false');
}

function hide_font_dialog() {
    if (!fontDialog || !fontDialogBackdrop) {
        return;
    }
    fontDialogBackdrop.classList.add('hidden');
    fontDialog.classList.add('hidden');
    fontDialogBackdrop.setAttribute('aria-hidden', 'true');
    fontDialog.setAttribute('aria-hidden', 'true');
    fontDialogNodeId = null;
}

function init_font_dialog() {
    fontDialog = document.getElementById('font_dialog');
    fontDialogBackdrop = document.getElementById('font_dialog_backdrop');
    fontDialogSelect = document.getElementById('font_dialog_select');
    fontDialogApply = document.getElementById('font_dialog_apply');
    fontDialogCancel = document.getElementById('font_dialog_cancel');
    if (!fontDialog || !fontDialogBackdrop || !fontDialogSelect || !fontDialogApply || !fontDialogCancel) {
        return;
    }

    var sizes = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72];
    fontDialogSelect.innerHTML = '';
    sizes.forEach(function (size) {
        var opt = document.createElement('option');
        opt.value = String(size);
        opt.textContent = String(size);
        fontDialogSelect.appendChild(opt);
    });

    fontDialogApply.addEventListener('click', function () {
        var nodeid = fontDialogNodeId || get_selected_nodeid();
        if (!nodeid) {
            hide_font_dialog();
            return;
        }
        var size = parseInt(fontDialogSelect.value, 10);
        if (!Number.isFinite(size) || size <= 0) {
            prompt_info('字号无效');
            return;
        }
        apply_font_size(nodeid, size);
        hide_font_dialog();
    });

    fontDialogCancel.addEventListener('click', function () {
        hide_font_dialog();
    });

    fontDialogBackdrop.addEventListener('click', function () {
        hide_font_dialog();
    });
}

function hide_style_dialog() {
    if (!styleDialog || !styleDialogBackdrop) {
        return;
    }
    styleDialogBackdrop.classList.add('hidden');
    styleDialog.classList.add('hidden');
    styleDialogBackdrop.setAttribute('aria-hidden', 'true');
    styleDialog.setAttribute('aria-hidden', 'true');
    styleDialogNodeId = null;
}

function show_style_dialog(nodeid) {
    if (!styleDialog || !styleDialogBackdrop || !styleDialogFont || !styleDialogSize || !styleDialogColor || !styleDialogBg) {
        return;
    }
    styleDialogNodeId = nodeid;
    var family = get_node_font_family(nodeid);
    ensure_style_font_option(family);
    styleDialogFont.value = family;
    var currentSize = get_node_font_size(nodeid);
    ensure_style_size_option(currentSize);
    styleDialogSize.value = String(currentSize);
    var colors = get_node_colors(nodeid);
    styleDialogColor.value = colors.fg;
    styleDialogBg.value = colors.bg;
    styleDialogBackdrop.classList.remove('hidden');
    styleDialog.classList.remove('hidden');
    styleDialogBackdrop.setAttribute('aria-hidden', 'false');
    styleDialog.setAttribute('aria-hidden', 'false');
}

function init_style_dialog() {
    styleDialog = document.getElementById('style_dialog');
    styleDialogBackdrop = document.getElementById('style_dialog_backdrop');
    styleDialogFont = document.getElementById('style_dialog_font');
    styleDialogSize = document.getElementById('style_dialog_size');
    styleDialogColor = document.getElementById('style_dialog_color');
    styleDialogBg = document.getElementById('style_dialog_bg');
    styleDialogApply = document.getElementById('style_dialog_apply');
    styleDialogCancel = document.getElementById('style_dialog_cancel');
    if (!styleDialog || !styleDialogBackdrop || !styleDialogFont || !styleDialogSize || !styleDialogColor || !styleDialogBg || !styleDialogApply || !styleDialogCancel) {
        return;
    }

    var fonts = [
        'Arial',
        'Helvetica',
        'Times New Roman',
        'Georgia',
        'Courier New',
        'Verdana',
        'Tahoma',
        'Trebuchet MS',
        'Impact',
        'Comic Sans MS',
        'sans-serif',
        'serif',
        'monospace',
    ];
    styleDialogFont.innerHTML = '';
    fonts.forEach(function (name) {
        var opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        styleDialogFont.appendChild(opt);
    });

    var sizes = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 56, 64, 72];
    styleDialogSize.innerHTML = '';
    sizes.forEach(function (size) {
        var opt = document.createElement('option');
        opt.value = String(size);
        opt.textContent = String(size);
        styleDialogSize.appendChild(opt);
    });

    styleDialogApply.addEventListener('click', function () {
        var nodeid = styleDialogNodeId || get_selected_nodeid();
        if (!nodeid) {
            hide_style_dialog();
            return;
        }
        var size = parseInt(styleDialogSize.value, 10);
        if (Number.isFinite(size) && size > 0) {
            apply_font_size(nodeid, size);
        }
        apply_node_style(nodeid, styleDialogFont.value, styleDialogColor.value, styleDialogBg.value);
        hide_style_dialog();
    });

    styleDialogCancel.addEventListener('click', function () {
        hide_style_dialog();
    });

    styleDialogBackdrop.addEventListener('click', function () {
        hide_style_dialog();
    });
}

function ensure_style_size_option(size) {
    if (!styleDialogSize) {
        return;
    }
    var existing = styleDialogSize.querySelector('option[value="' + size + '"]');
    if (!existing) {
        var opt = document.createElement('option');
        opt.value = String(size);
        opt.textContent = String(size);
        opt.setAttribute('data-temp', '1');
        styleDialogSize.appendChild(opt);
    }
}

function ensure_style_font_option(name) {
    if (!styleDialogFont || !name) {
        return;
    }
    var existing = styleDialogFont.querySelector('option[value="' + name + '"]');
    if (!existing) {
        var opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        opt.setAttribute('data-temp', '1');
        styleDialogFont.appendChild(opt);
    }
}
function open_empty() {
    var options = {
        container: 'jsmind_container',
        theme: 'greensea',
        editable: true,
        log_level: 'debug',
        view: {
            engine: 'canvas',
            draggable: true,
            enable_device_pixel_ratio: false,
        },
        plugin: {
            screenshot: {
                background: '#ffffff',
            },
        },
    };
    _jm = new jsMind(options);
    _jm.show();

    init_context_menu();
    init_font_dialog();
    init_style_dialog();
}

function open_json() {
    var mind = {
        meta: {
            name: 'jsMind remote',
            author: 'hizzgdev@163.com',
            version: '0.2',
        },
        format: 'node_tree',
        data: {
            id: 'root',
            topic: 'jsMind',
            children: [
                {
                    id: 'easy',
                    topic: 'Easy',
                    direction: 'left',
                    children: [
                        { id: 'easy1', topic: 'Easy to show' },
                        { id: 'easy2', topic: 'Easy to edit' },
                        { id: 'easy3', topic: 'Easy to store' },
                        { id: 'easy4', topic: 'Easy to embed' },
                        {
                            'id': 'other3',
                            'background-image': 'ant.png',
                            'width': '100',
                            'height': '100',
                        },
                    ],
                },
                {
                    id: 'open',
                    topic: 'Open Source',
                    direction: 'right',
                    children: [
                        {
                            'id': 'open1',
                            'topic': 'on GitHub',
                            'background-color': '#eee',
                            'foreground-color': 'blue',
                        },
                        { id: 'open2', topic: 'BSD License' },
                    ],
                },
                {
                    id: 'powerful',
                    topic: 'Powerful',
                    direction: 'right',
                    children: [
                        { id: 'powerful1', topic: 'Base on Javascript' },
                        { id: 'powerful2', topic: 'Base on HTML5' },
                        { id: 'powerful3', topic: 'Depends on you' },
                    ],
                },
                {
                    id: 'other',
                    topic: 'test node',
                    direction: 'left',
                    children: [
                        { id: 'other1', topic: "I'm from local variable" },
                        { id: 'other2', topic: 'I can do everything' },
                    ],
                },
            ],
        },
    };
    _jm.show(mind);
}

function open_remote() {
    fetch('data_example.json')
        .then(resp => resp.json())
        .then(mind => _jm.show(mind));
}

function screen_shot() {
    _jm.shoot();
}

function show_data() {
    var mind_data = _jm.get_data();
    var mind_string = jsMind.util.json.json2string(mind_data);
    prompt_info(mind_string);
}

function save_file() {
    var mind_data = _jm.get_data();
    var mind_name = mind_data.meta.name;
    var mind_str = jsMind.util.json.json2string(mind_data);
    jsMind.util.file.save(mind_str, 'text/jsmind', mind_name + '.jm');
}

function open_file() {
    var file_input = document.getElementById('file_input');
    var files = file_input.files;
    if (files.length > 0) {
        var file_data = files[0];
        jsMind.util.file.read(file_data, function (jsmind_data, jsmind_name) {
            var mind = jsMind.util.json.string2json(jsmind_data);
            if (!!mind) {
                _jm.show(mind);
            } else {
                prompt_info('can not open this file as mindmap');
            }
        });
    } else {
        prompt_info('please choose a file first');
    }
}

function select_node() {
    var nodeid = 'other';
    _jm.select_node(nodeid);
}

function show_selected() {
    var selected_node = _jm.get_selected_node();
    if (!!selected_node) {
        prompt_info(selected_node.topic);
    } else {
        prompt_info('nothing');
    }
}

function get_selected_nodeid() {
    var selected_node = _jm.get_selected_node();
    if (!!selected_node) {
        return selected_node.id;
    } else {
        return null;
    }
}

function add_node() {
    var selected_node = _jm.get_selected_node(); // as parent of new node
    if (!selected_node) {
        prompt_info('please select a node first.');
        return;
    }

    var nodeid = jsMind.util.uuid.newid();
    var topic = '* Node_' + nodeid.substr(nodeid.length - 6) + ' *';
    var node = _jm.add_node(selected_node, nodeid, topic);
}

var imageChooser = document.getElementById('image-chooser');

imageChooser.addEventListener(
    'change',
    function (event) {
        // Read file here.
        var reader = new FileReader();
        reader.onloadend = function () {
            var target_node = null;
            if (imageTargetNodeId) {
                target_node = _jm.get_node(imageTargetNodeId);
            }
            if (!target_node) {
                target_node = _jm.get_selected_node();
            }
            if (!target_node) {
                prompt_info('please select a node first.');
                imageTargetNodeId = null;
                return;
            }

            var img = new Image();
            img.onload = function () {
                var nodeid = jsMind.util.uuid.newid();
                var topic = undefined;
                var data = {
                    'background-image': reader.result,
                    'width': String(Math.round(img.width * 0.5)),
                    'height': String(Math.round(img.height * 0.5)),
                };

                // 输出图片路径信息
                var file = imageChooser.files[0];
                if (file) {
                    var imagePath = file.name;
                    var imageSize = (file.size / 1024).toFixed(2) + ' KB';
                    var imageType = file.type || 'unknown';
                    // prompt_info('Image added: ' + imagePath + ' (' + imageSize + ', ' + imageType + ')');
                    console.log('Image path:', imagePath);
                    console.log('Original size:', img.width + 'x' + img.height);
                    console.log('Scaled size:', data.width + 'x' + data.height);
                }

                _jm.add_node(target_node, nodeid, topic, data);
                imageTargetNodeId = null;
            };
            img.src = reader.result;
        };

        var file = imageChooser.files[0];
        if (file) {
            reader.readAsDataURL(file);
        }
    },
    false
);

function add_image_node() {
    var selected_node = _jm.get_selected_node(); // as parent of new node
    if (!selected_node) {
        prompt_info('please select a node first.');
        return;
    }

    imageChooser.focus();
    imageChooser.click();
}

function modify_node() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    // modify the topic
    _jm.update_node(selected_id, '--- modified ---');
}

function move_to_first() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    _jm.move_node(selected_id, '_first_');
}

function move_to_last() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    _jm.move_node(selected_id, '_last_');
}

function move_node() {
    // move a node before another
    _jm.move_node('other', 'open');
}

function remove_node() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    _jm.remove_node(selected_id);
}

// function change_text_font() {
//     var selected_id = get_selected_nodeid();
//     if (!selected_id) {
//         prompt_info('please select a node first.');
//         return;
//     }

//     if (!fontDialog) {
//         init_font_dialog();
//     }
//     if (fontDialog && fontDialogBackdrop && fontDialogSelect) {
//         show_font_dialog(selected_id);
//         return;
//     }

//     var input = prompt('请输入字号（如 12-72）', String(get_node_font_size(selected_id)));
//     if (input === null) {
//         return;
//     }
//     var size = parseInt(input, 10);
//     if (!Number.isFinite(size) || size <= 0) {
//         prompt_info('字号无效');
//         return;
//     }
//     apply_font_size(selected_id, size);
// }

function change_text_style() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    if (!styleDialog) {
        init_style_dialog();
    }
    if (styleDialog && styleDialogBackdrop && styleDialogFont) {
        show_style_dialog(selected_id);
        return;
    }

    prompt_info('style dialog not available');
}

function change_text_color() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    _jm.set_node_color(selected_id, null, '#000');
}

function change_background_color() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    _jm.set_node_color(selected_id, '#eee', null);
}

function change_background_image() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    _jm.set_node_background_image(selected_id, 'ant.png', 100, 100);
}

function set_theme(theme_name) {
    _jm.set_theme(theme_name);
}

var zoomInButton = document.getElementById('zoom-in-button');
var zoomOutButton = document.getElementById('zoom-out-button');

function zoomIn() {
    if (_jm.view.zoom_in()) {
        zoomOutButton.disabled = false;
    } else {
        zoomInButton.disabled = true;
    }
}

function zoomOut() {
    if (_jm.view.zoom_out()) {
        zoomInButton.disabled = false;
    } else {
        zoomOutButton.disabled = true;
    }
}

function toggle_editable(btn) {
    var editable = _jm.get_editable();
    if (editable) {
        _jm.disable_edit();
        btn.innerHTML = 'enable editable';
    } else {
        _jm.enable_edit();
        btn.innerHTML = 'disable editable';
    }
}

// this method change size of container, perpare for adjusting jsmind
function change_container() {
    var c = document.getElementById('jsmind_container');
    c.style.width = '800px';
    c.style.height = '500px';
}

function resize_jsmind() {
    _jm.resize();
}

function expand() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    _jm.expand_node(selected_id);
}

function collapse() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    _jm.collapse_node(selected_id);
}

function toggle() {
    var selected_id = get_selected_nodeid();
    if (!selected_id) {
        prompt_info('please select a node first.');
        return;
    }

    _jm.toggle_node(selected_id);
}

function expand_all() {
    _jm.expand_all();
}

function expand_to_level2() {
    _jm.expand_to_depth(2);
}

function expand_to_level3() {
    _jm.expand_to_depth(3);
}

function collapse_all() {
    _jm.collapse_all();
}

function get_nodearray_data() {
    var mind_data = _jm.get_data('node_array');
    var mind_string = jsMind.util.json.json2string(mind_data);
    prompt_info(mind_string);
}

function save_nodearray_file() {
    var mind_data = _jm.get_data('node_array');
    var mind_name = mind_data.meta.name;
    var mind_str = jsMind.util.json.json2string(mind_data);
    jsMind.util.file.save(mind_str, 'text/jsmind', mind_name + '.jm');
}

function open_nodearray() {
    var file_input = document.getElementById('file_input_nodearray');
    var files = file_input.files;
    if (files.length > 0) {
        var file_data = files[0];
        jsMind.util.file.read(file_data, function (jsmind_data, jsmind_name) {
            var mind = jsMind.util.json.string2json(jsmind_data);
            if (!!mind) {
                _jm.show(mind);
            } else {
                prompt_info('can not open this file as mindmap');
            }
        });
    } else {
        prompt_info('please choose a file first');
    }
}

function get_freemind_data() {
    var mind_data = _jm.get_data('freemind');
    var mind_string = jsMind.util.json.json2string(mind_data);
    alert(mind_string);
}

function save_freemind_file() {
    var mind_data = _jm.get_data('freemind');
    var mind_name = mind_data.meta.name || 'freemind';
    var mind_str = mind_data.data;
    jsMind.util.file.save(mind_str, 'text/xml', mind_name + '.mm');
}

function open_freemind() {
    var file_input = document.getElementById('file_input_freemind');
    var files = file_input.files;
    if (files.length > 0) {
        var file_data = files[0];
        jsMind.util.file.read(file_data, function (freemind_data, freemind_name) {
            if (freemind_data) {
                var mind_name = freemind_name;
                if (/.*\.mm$/.test(mind_name)) {
                    mind_name = freemind_name.substring(0, freemind_name.length - 3);
                }
                var mind = {
                    meta: {
                        name: mind_name,
                        author: 'hizzgdev@163.com',
                        version: '1.0.1',
                    },
                    format: 'freemind',
                    data: freemind_data,
                };
                _jm.show(mind);
            } else {
                prompt_info('can not open this file as mindmap');
            }
        });
    } else {
        prompt_info('please choose a file first');
    }
}

function prompt_info(msg) {
    alert(msg);
}

open_empty();
