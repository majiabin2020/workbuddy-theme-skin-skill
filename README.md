# WorkBuddy客户端定制专属主题皮肤Skill

> 通过 Chrome DevTools Protocol (CDP) 向 WorkBuddy 桌面应用注入自定义 CSS 和 JS，实现完整的界面换肤——颜色主题、背景图片、文字替换、头像替换、隐藏元素，全程无需修改应用源码，随时可恢复原版。

## 这是什么

这是一个 [WorkBuddy](https://www.codebuddy.cn/) 桌面应用的**主题皮肤定制技能包（Skill）**。它提供了一整套从取色到注入到启动器的工作流，让任何人都能轻松打造属于自己的专属主题皮肤。

### 能做到什么

| 能力 | 说明 |
|------|------|
| **颜色主题** | 从参考图片自动提取主色调，生成覆盖全部 UI 区域的 CSS 主题 |
| **背景图片** | 在新建任务页设置背景图，配合磨砂玻璃效果让消息卡片半透明+模糊 |
| **文字替换** | 修改应用中显示的名称、标语等文字内容 |
| **头像替换** | 将左下角默认头像替换为自定义图片 |
| **隐藏元素** | 隐藏不需要的界面元素（如广告按钮） |
| **一键启动** | 提供启动器脚本，双击即可应用主题，支持一键恢复原版 |

### 核心原理

WorkBuddy 是 Electron 应用，通过环境变量 `WORKBUDDY_REMOTE_DEBUGGING_PORT` 开启 CDP 调试端口。连接该端口后：

1. **CSS 注入** — 在页面中插入 `<style>` 标签覆盖原生样式，用 `!important` 确保优先级
2. **JS 注入** — 执行 JS 修改 DOM（文字、头像、隐藏元素），用 `MutationObserver` 对抗 React 重渲染
3. **类名匹配** — WorkBuddy 使用 React CSS Modules，类名含哈希后缀（如 `_assistantRow_14nyt_184`），用 `[class*="prefix"]` 属性选择器匹配

## 文件结构

```
workbuddy-theme-customizer/
├── SKILL.md                          # Skill 完整工作流说明
├── scripts/
│   ├── inject.js                     # CDP CSS 注入器
│   ├── text-replace.js               # 文字/头像/元素操控器
│   ├── extract_colors.py             # 图片取色器（Python + Pillow）
│   ├── inspect_dom.js                # DOM 探查工具（调试用）
│   └── launcher.sh                   # 启动器模板（start/inject/restore）
├── references/
│   └── dom-reference.md              # WorkBuddy 5.2.x 完整 DOM 类名参考
└── assets/
    └── theme-template.css            # CSS 主题模板（覆盖全部 UI 区域）
```

## 使用方法

### 前置条件

- **macOS** + WorkBuddy 桌面应用（`/Applications/WorkBuddy.app`）
- **Node.js**（WorkBuddy 自带 managed Node 或系统 Node 均可）
- **chrome-remote-interface** npm 包
- **Python 3 + Pillow**（仅取色时需要）

### 安装依赖

```bash
# 安装 chrome-remote-interface
cd ~/.workbuddy/binaries/node/workspace && npm install chrome-remote-interface

# 安装 Pillow（取色用，可选）
pip3 install Pillow
```

### 完整工作流（7 步）

#### 第 1 步：提取配色（可选）

提供一张参考图片，自动提取主色调：

```bash
python3 scripts/extract_colors.py your-image.jpg
```

输出一组 CSS 变量（`--t-bg`、`--t-surface`、`--t-accent` 等），直接填入 CSS 模板。

> 如果你想手动指定配色，跳过此步。

#### 第 2 步：生成主题 CSS

以 `assets/theme-template.css` 为起点，将取色结果填入 `:root` 变量块。模板已覆盖 WorkBuddy 全部主要区域：

- 侧边栏、对话列表、主内容区
- 顶部标题栏（原生白色，**最易遗漏**）
- AI 消息、用户消息、欢迎卡片
- 输入区、按钮、代码块、弹窗、滚动条等

保存到 `~/.workbuddy/themes/your-theme/theme.css`。

#### 第 3 步：背景图片（可选）

在 CSS 中取消注释背景图规则，替换图片路径：

```css
.main-content--chat {
  background: url("file:///path/to/your/image.jpg") right center / auto 100% no-repeat !important;
  background-color: var(--t-bg) !important;
}
.chat-container, .wb-cb-chat {
  background: transparent !important;
}
```

配合磨砂玻璃效果，让消息卡片半透明 + 模糊（背景图若隐若现但不影响阅读）：

```css
/* AI 消息 — 70% 不透明 + 24px 模糊 */
[class*="_assistantMessage_"] {
  background: rgba(250,245,234,0.70) !important;
  backdrop-filter: blur(24px) saturate(1.15) !important;
}

/* 欢迎卡片 — 更透明，突出背景图 */
[class*="_chatMessageBox_"] {
  background: rgba(247,242,232,0.25) !important;
  backdrop-filter: blur(30px) !important;
}

/* 代码块/表格保持不透明，保证可读性 */
[class*="_assistantMessage_"] pre,
[class*="_assistantMessage_"] code {
  background: var(--t-card) !important;
  backdrop-filter: none !important;
}
```

#### 第 4 步：文字/头像替换（可选）

创建 JSON 配置文件：

```json
{
  "replacements": [
    { "selector": ".logo-workbuddy-title", "from": "WorkBuddy", "to": "我的应用" },
    { "text": "你的职场超能力", "to": "我的标语" },
    { "text": "WorkBuddy", "to": "我的应用", "headingOnly": true }
  ],
  "avatar": {
    "selector": ".user-menu-trigger-avatar-img",
    "url": "file:///path/to/avatar.jpg"
  },
  "hideElements": [
    { "selector": ".growth-plan-entry" }
  ]
}
```

#### 第 5 步：注入

```bash
# 注入 CSS 主题
NODE_PATH=~/.workbuddy/binaries/node/workspace/node_modules \
  node scripts/inject.js ~/.workbuddy/themes/your-theme/theme.css 9222

# 注入文字/头像替换
NODE_PATH=~/.workbuddy/binaries/node/workspace/node_modules \
  node scripts/text-replace.js 9222 your-config.json
```

#### 第 6 步：创建启动器

复制 `scripts/launcher.sh`，修改顶部配置变量：

```bash
THEME_NAME="your-theme"
THEME_DIR="$HOME/.workbuddy/themes/your-theme"
INJECT_JS="path/to/scripts/inject.js"
TEXT_REPLACE_JS="path/to/scripts/text-replace.js"
TEXT_REPLACE_CONFIG="path/to/your-config.json"
NODE_BIN="/path/to/node"
NODE_PATH="/path/to/node_modules"
```

使用方式：

```bash
./launcher.sh            # 关闭 WorkBuddy → 设置 CDP → 启动 → 注入
./launcher.sh inject     # 仅注入（不重启）
./launcher.sh restore    # 恢复原版
```

macOS 下可创建 `.app` bundle 实现双击启动。

#### 第 7 步：验证

```bash
# 查看所有可见元素的 class、尺寸、背景色
NODE_PATH=~/.workbuddy/binaries/node/workspace/node_modules \
  node scripts/inspect_dom.js 9222

# 查看指定元素的详细计算样式
node scripts/inspect_dom.js 9222 --styles ".workbuddy-topbar"

# 查找包含指定文本的元素
node scripts/inspect_dom.js 9222 --find "WorkBuddy"

# 检查背景图加载状态
node scripts/inspect_dom.js 9222 --bg
```

## 重要注意事项

1. **环境变量传递**：macOS 上 `launchctl setenv` 仅在 GUI session 有效。终端运行 launcher.sh 时先 `launchctl setenv`，再 `open -a WorkBuddy`；或通过 `.app` bundle 双击启动。

2. **CSS Modules 哈希类名**：WorkBuddy 用 React CSS Modules，类名带哈希后缀。必须用 `[class*="prefix"]` 属性选择器匹配，不能用完整类名。

3. **React 重渲染**：React 重新渲染会覆盖 inline style。CSS 注入用 `<style>` 标签 + `!important` 对抗；JS 修改用 `MutationObserver` 持续监听。

4. **!important**：所有 CSS 规则必须加 `!important`，否则会被原生样式覆盖。

5. **恢复原版**：运行 `launcher.sh restore` 或直接重启 WorkBuddy（不设置 CDP 环境变量）即可恢复。

6. **版本兼容**：DOM 类名参考基于 WorkBuddy 5.2.6。若版本更新导致类名变化，运行 `inspect_dom.js` 重新探查。

## DOM 类名参考

完整的 WorkBuddy 5.2.x DOM 类名列表见 [`references/dom-reference.md`](references/dom-reference.md)，覆盖 13 个区域、100+ 类名。

## 技术栈

- **Chrome DevTools Protocol (CDP)** — 通过 `chrome-remote-interface` 连接 Electron 应用
- **CSS Variables** — 主题色变量驱动全部 UI
- **MutationObserver** — 持续监听 DOM 变化，对抗 React 重渲染
- **Pillow** — 图片量化取色
- **backdrop-filter** — 磨砂玻璃效果

## License

MIT License - 见 [LICENSE](LICENSE)

## 贡献者

- **majiabin2020** — 创建者 & 维护者

## 致谢

感谢 WorkBuddy 提供的优秀桌面 AI 助手应用，本技能包旨在为用户提供个性化定制能力。
