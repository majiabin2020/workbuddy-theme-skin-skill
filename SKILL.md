---
name: workbuddy-theme-customizer
description: "WorkBuddy 桌面应用主题皮肤定制器。通过 Chrome DevTools Protocol (CDP) 注入 CSS、替换文字、替换头像、隐藏元素，实现完整的 WorkBuddy 界面换肤。包含取色脚本、CSS 模板、CDP 注入器、启动器模板和 DOM 类名参考。当用户想要修改 WorkBuddy 的外观主题、颜色、背景图、文字、头像，或隐藏界面元素时使用此 skill。"
agent_created: true
---

# WorkBuddy 主题皮肤定制器

## 概述

通过 CDP（Chrome DevTools Protocol）向 WorkBuddy 桌面应用注入自定义 CSS 和 JS，实现完整的界面换肤。无需修改 WorkBuddy 源码，所有定制通过外部注入完成，随时可恢复原版。

## 适用场景

- 用户想给 WorkBuddy 换一套颜色主题（基于参考图片或自定义配色）
- 用户想在 WorkBuddy 中设置背景图片
- 用户想修改 WorkBuddy 中显示的文字（如应用名称、标语）
- 用户想替换 WorkBuddy 中的头像
- 用户想隐藏 WorkBuddy 中的某些界面元素（如广告按钮）
- 用户想要一个可重复使用的启动器来应用主题

## 前置条件

1. **WorkBuddy 桌面应用**已安装（macOS，`/Applications/WorkBuddy.app`）
2. **Node.js** 可用（WorkBuddy 自带的 managed Node 或系统 Node）
3. **chrome-remote-interface** npm 包已安装
4. **Python 3 + Pillow**（仅取色时需要）

## 核心原理

WorkBuddy 是 Electron 应用，通过环境变量 `WORKBUDDY_REMOTE_DEBUGGING_PORT` 开启 CDP 调试端口。连接该端口后，可以：
- 注入 `<style>` 标签覆盖 CSS（主题换肤）
- 执行 JS 修改 DOM（文字替换、头像替换、隐藏元素）
- 使用 MutationObserver 持续监听，对抗 React 重渲染

WorkBuddy 使用 React + CSS Modules，类名包含哈希后缀（如 `_assistantRow_14nyt_184`），需用 `[class*="prefix"]` 属性选择器匹配。

## 完整工作流

### 第 1 步：安装依赖

确保 `chrome-remote-interface` 已安装到 Node 工作区：

```bash
cd <node-workspace-dir> && npm install chrome-remote-interface
```

若使用 WorkBuddy 自带 managed Node，工作区路径为 `~/.workbuddy/binaries/node/workspace`。

### 第 2 步：提取配色（可选）

若用户提供了参考图片，运行取色脚本提取主色调：

```bash
python3 scripts/extract_colors.py <图片路径>
```

脚本输出一组 CSS 变量（`--t-bg`、`--t-surface`、`--t-accent` 等），直接填入 CSS 模板。

若用户直接指定了配色方案，跳过此步。

### 第 3 步：生成主题 CSS

以 `assets/theme-template.css` 为起点，将取色结果（或用户指定的颜色）填入 `:root` 变量块。模板已覆盖 WorkBuddy 5.2.x 的全部主要区域：

- 侧边栏（`.conversation-sidebar`、`.sidebar-next-*`）
- 对话列表（`.conversation-list-*`、`.conversation-item`）
- 主内容区（`.main-content`、`.chat-container`）
- 顶部标题栏（`.workbuddy-topbar`）— **最易遗漏，原生白色**
- 消息内容（AI 消息、用户消息、欢迎卡片）
- 输入区、按钮、代码块、弹窗、滚动条等

将生成的 CSS 保存到主题目录，例如 `~/.workbuddy/themes/<theme-name>/theme.css`。

### 第 4 步：可选功能

#### 4a. 背景图片

在 CSS 中添加背景图规则，让主内容区显示用户图片：

```css
.main-content--chat {
  background: url("file://<图片绝对路径>") right center / auto 100% no-repeat !important;
  background-color: var(--t-bg) !important;
}
.chat-container, .wb-cb-chat {
  background: transparent !important;
}
```

配合磨砂玻璃效果，让消息卡片半透明 + 模糊：

```css
[class*="_assistantMessage_"] {
  background: rgba(250,245,234,0.70) !important;
  backdrop-filter: blur(24px) saturate(1.15) !important;
}
[class*="_chatMessageBox_"] {  /* 欢迎卡片 — 更透明 */
  background: rgba(247,242,232,0.25) !important;
  backdrop-filter: blur(30px) !important;
}
```

注意：代码块、表格等需要保持不透明以保证可读性：

```css
[class*="_assistantMessage_"] pre,
[class*="_assistantMessage_"] code { background: var(--t-card) !important; backdrop-filter: none !important; }
```

#### 4b. 文字替换

创建文字替换配置，修改 WorkBuddy 中显示的文字（如应用名称、标语）：

```javascript
// 保存为 text-replace-config.js
module.exports = {
  replacements: [
    { selector: ".logo-workbuddy-title", from: "WorkBuddy", to: "你的名称" },
    { text: "你的职场超能力", to: "你的标语" },
    { text: "WorkBuddy", to: "你的名称", headingOnly: true }
  ],
  avatar: {
    selector: ".user-menu-trigger-avatar-img",
    url: "file://<头像图片绝对路径>"
  },
  hideElements: [
    { selector: ".growth-plan-entry" },
    { text: "做任务赢积分好礼" }
  ]
};
```

然后运行 `scripts/text-replace.js` 注入，MutationObserver 会持续保持替换效果。

#### 4c. 隐藏元素

两种方式：
- **CSS 方式**（推荐，更高效）：在 theme.css 中添加 `display:none !important`
- **JS 方式**（兜底）：在 text-replace 配置的 `hideElements` 中指定

### 第 5 步：注入

使用 `scripts/inject.js` 通过 CDP 注入 CSS：

```bash
NODE_PATH=<node_modules路径> node scripts/inject.js <css文件路径> [端口号]
```

使用 `scripts/text-replace.js` 注入文字/头像/隐藏：

```bash
NODE_PATH=<node_modules路径> node scripts/text-replace.js [端口号] [配置文件路径]
```

### 第 6 步：创建启动器

使用 `scripts/launcher.sh` 创建可重复使用的启动器。编辑脚本顶部的配置变量：

```bash
THEME_NAME="你的主题名"
THEME_DIR="$HOME/.workbuddy/themes/你的主题名"
DEBUG_PORT=9222
```

启动器支持三种模式：
- `./launcher.sh` — 关闭 WorkBuddy → 设置 CDP 环境变量 → 启动 WorkBuddy → 注入 CSS + 文字替换
- `./launcher.sh inject` — 仅注入（不重启 WorkBuddy）
- `./launcher.sh restore` — 恢复原版（清除环境变量 → 重启 WorkBuddy）

macOS 下可创建 .app bundle 实现双击启动。

### 第 7 步：验证

使用 `scripts/inspect_dom.js` 通过 CDP 检查实际 DOM 结构和计算样式：

```bash
NODE_PATH=<node_modules路径> node scripts/inspect_dom.js [端口号]
```

可验证 CSS 变量是否生效、背景图是否加载、元素是否已隐藏等。

## DOM 类名参考

完整的 WorkBuddy 5.2.x DOM 类名列表见 `references/dom-reference.md`。如果 WorkBuddy 版本更新导致类名变化，运行 `inspect_dom.js` 重新探查。

## 重要注意事项

1. **环境变量传递**：macOS 上 `launchctl setenv` 仅在 GUI session 中有效。从终端运行 launcher.sh 时，先 `launchctl setenv WORKBUDDY_REMOTE_DEBUGGING_PORT 9222`，再用 `open -a WorkBuddy` 启动。若通过 .app bundle 双击启动则自动生效。
2. **CSS Modules 哈希类名**：WorkBuddy 用 React CSS Modules，类名带哈希后缀。必须用 `[class*="prefix"]` 属性选择器匹配，不能用完整类名。
3. **React 重渲染**：React 重新渲染会覆盖 inline style。CSS 注入用 `<style>` 标签 + `!important` 对抗；JS 修改用 MutationObserver 持续监听。
4. **!important**：所有 CSS 规则必须加 `!important`，否则会被 WorkBuddy 原生样式覆盖。
5. **恢复原版**：运行 `launcher.sh restore` 或直接重启 WorkBuddy（不设置 CDP 环境变量）即可恢复。

## 文件清单

| 文件 | 用途 |
|------|------|
| `scripts/inject.js` | CDP CSS 注入器，读取 CSS 文件注入到 WorkBuddy |
| `scripts/text-replace.js` | CDP 文字/头像/元素操控器，支持配置文件 |
| `scripts/launcher.sh` | 启动器模板，含 start/inject/restore 三种模式 |
| `scripts/extract_colors.py` | 从图片提取主色调，输出 CSS 变量 |
| `scripts/inspect_dom.js` | DOM 探查工具，用于发现和验证类名 |
| `references/dom-reference.md` | WorkBuddy 5.2.x 完整 DOM 类名参考 |
| `assets/theme-template.css` | CSS 主题模板，覆盖全部主要 UI 区域 |
