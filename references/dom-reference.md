# WorkBuddy 5.2.x DOM 类名参考

> 通过 CDP 实际探查 WorkBuddy 5.2.6 (Electron 37.10.3) 获得。
> WorkBuddy 使用 React + CSS Modules，类名含哈希后缀。
> 若版本更新导致类名变化，运行 `inspect_dom.js` 重新探查。

## 类名匹配策略

WorkBuddy 的 CSS Modules 类名格式为 `prefix_hash_size`（如 `_assistantRow_14nyt_184`），哈希部分会随版本变化。匹配策略：

| 类型 | 示例 | 匹配方式 |
|------|------|----------|
| 稳定类名 | `.conversation-sidebar` | 直接用完整类名 |
| CSS Modules 类名 | `_assistantRow_14nyt_184` | 用 `[class*="_assistantRow_"]` 属性选择器 |
| BEM 类名 | `.sidebar-next-top-button--menu` | 直接用完整类名 |

## 按区域分类

### 1. 侧边栏

| 选择器 | 说明 |
|--------|------|
| `.conversation-sidebar` | 侧边栏根容器 |
| `.sidebar-next` | 侧边栏新布局 |
| `.sidebar-next-body` | 侧边栏主体 |
| `.sidebar-next-top-button` | 顶部按钮 |
| `.sidebar-next-top-button--menu` | 菜单按钮 |
| `.sidebar-next-top-button--maximize` | 最大化按钮 |
| `.sidebar-next-main-header` | 主头部 |
| `.sidebar-next-main-header__left` | 头部左侧 |
| `.sidebar-next-main-header__actions` | 头部操作区 |
| `.sidebar-next-inline-nav` | 内联导航 |
| `.sidebar-next-collapse-toggle` | 折叠按钮 |

### 2. 底部用户菜单

| 选择器 | 说明 |
|--------|------|
| `.user-menu` | 用户菜单根 |
| `.user-menu-trigger` | 触发器 |
| `.user-menu-trigger-wrapper` | 触发器容器 |
| `.user-menu-trigger-name` | 用户名 |
| `.user-menu-trigger-name-group` | 用户组名 |
| `.user-menu-trigger-avatar` | 头像容器 (div) |
| `.user-menu-trigger-avatar-img` | 头像图片 (img, 30×30) |

### 3. 对话列表

| 选择器 | 说明 |
|--------|------|
| `.conversation-list` | 列表根 |
| `.conversation-list-content` | 列表内容 |
| `.conversation-list-header` | 列表头部 |
| `.conversation-list-topbar` | 顶部栏 |
| `.conversation-list-topbar-actions` | 顶部操作 |
| `.conversation-list-footer` | 底部 |
| `.conversation-list-logo` | Logo |
| `.conversation-list-logo-row` | Logo 行 |
| `.logo-workbuddy-title` | Logo 文字（可替换文字） |
| `.conversation-list-search-button` | 搜索按钮 |
| `.conversation-list-version-badge` | 版本徽标 |
| `.conversation-list-tabs` | Tab 栏 |
| `.conversation-list-tab-button` | Tab 按钮 |
| `.conversation-list-tab-button-sub` | Tab 副文本 |
| `.conversation-item` | 对话项卡片 |
| `.conversation-agent-card` | Agent 卡片 |
| `.conversation-section` | 分组 |
| `.conversation-section-label` | 分组标签 |
| `.conversation-show-more-button` | "显示更多" 按钮 |
| `.task-filter-trigger` | 筛选触发器 |

### 4. 主内容区

| 选择器 | 说明 |
|--------|------|
| `.main-content` | 主内容根 |
| `.main-content--chat` | 聊天模式主内容（背景图挂载点，约 1174×940） |
| `.teams-main-content` | 团队主内容 |
| `.teams-container` | 团队容器 |
| `.teams-content-wrapper` | 团队内容包裹 |
| `.chat-container` | 聊天容器 |
| `.wb-cb-chat` | CB 聊天 |
| `[class*="_cbChat_"]` | CSS Modules 聊天容器 |
| `[class*="_chatMessageContainer_"]` | 消息容器 |
| `.group-messages` | 消息分组 |
| `[class*="_gridViewItem_48kdk"]` | Grid 视图项（需设透明以显示背景图） |

### 5. 顶部标题栏（最易遗漏）

> 原生背景为白色 `rgb(250, 250, 250)`，必须覆盖！

| 选择器 | 说明 |
|--------|------|
| `.workbuddy-topbar` | 标题栏（高度 56px） |
| `.workbuddy-topbar--mac` | macOS 修饰类 |
| `.workbuddy-topbar-title` | 标题文字 |
| `.workbuddy-topbar-title--workspace` | 工作空间标题 |
| `.workbuddy-topbar-title-area` | 标题区域 |
| `.workbuddy-topbar-options` | 选项区 |
| `.workbuddy-topbar-left` | 左侧区 |
| `.workbuddy-topbar-actions` | 操作区 |
| `.workbuddy-topbar-edit-button` | 编辑按钮 |

### 6. 消息内容

| 选择器 | 说明 |
|--------|------|
| `[class*="_assistantMessage_"]` | AI 消息气泡 |
| `[class*="_assistantRow_"]` | AI 消息行 |
| `[class*="_assistantMessageContent_"]` | AI 消息内容 |
| `[class*="_assistantTextContent_"]` | AI 文本内容 |
| `[class*="_assistantReasoningHeader_"]` | AI 推理头部 |
| `[class*="_assistantReasoningContent_"]` | AI 推理内容 |
| `[class*="_assistantFeedback_"]` | AI 反馈区 |
| `[class*="_userMessage_"]` | 用户消息 |
| `[class*="_userMessageBubble_"]` | 用户消息气泡 |
| `[class*="_userMessageText_"]` | 用户消息文本 |
| `[class*="_userMessageWrapper_"]` | 用户消息包裹 |
| `[class*="_chatMessageBox_"]` | 聊天消息框（欢迎卡片） |
| `[class*="_loadingMessage_"]` | 加载消息 |
| `[class*="_avatarWrapper_"]` | 消息头像容器 |
| `.cb-markdown` | Markdown 渲染容器 |
| `.cb-markdown-pre-container` | 代码块容器 |
| `.cb-markdown-table-wrapper` | 表格容器 |
| `.cb-message-time-tip` | 时间提示 |

### 7. 欢迎卡片标题

| 选择器 | 说明 |
|--------|------|
| `.wb-home-header__title` | 欢迎标题 (H1, 默认 "WorkBuddy") |
| `.wb-home-header__subtitle` | 欢迎副标题 (P, 默认 "你的职场超能力") |

### 8. 输入区

| 选择器 | 说明 |
|--------|------|
| `[class*="_input-area-container_"]` | 输入区容器 |
| `[class*="_inputBottom_"]` | 底部输入 |
| `[class*="_editable_"]` | 可编辑区域 |

### 9. 右侧详情面板

| 选择器 | 说明 |
|--------|------|
| `.detail-panel` | 详情面板 |
| `.detail-panel-container` | 面板容器 |
| `.detail-sidebar` | 侧边详情 |
| `.detail-sidebar__body` | 详情主体 |
| `.detail-sidebar__header-slot` | 详情头部 |
| `.detail-layout` | 详情布局 |
| `.cb-overview-panel` | 概览面板 |

### 10. 任务进度

| 选择器 | 说明 |
|--------|------|
| `.cb-task-progress` | 任务进度 |
| `.cb-task-progress__step` | 进度步骤 |
| `.cb-task-progress__step--completed` | 已完成步骤 |
| `.cb-task-progress__step--in-progress` | 进行中步骤 |
| `.cb-task-progress__step-text` | 步骤文本 |
| `.cb-task-progress__step-connector` | 步骤连接线 |
| `.cb-task-progress__step-icon` | 步骤图标 |

### 11. 按钮

| 选择器 | 说明 |
|--------|------|
| `.cb-button` | 通用按钮 |
| `.cb-button--primary` | 主按钮 |
| `.cb-button--secondary` | 次要按钮 |
| `.cb-button--icon-only` | 图标按钮 |
| `.cb-button--small` | 小按钮 |
| `.wb-button--primary` | WB 主按钮 |
| `.wb-button--ghost` | WB 幽灵按钮 |
| `.fixed-action-button` | 固定操作按钮 |

### 12. 广告/推广元素

| 选择器 | 说明 |
|--------|------|
| `.growth-plan-entry` | "做任务赢积分好礼" 广告按钮 |

### 13. 其他

| 选择器 | 说明 |
|--------|------|
| `.view-selector-root` | 视图选择器 |
| `.view-selector-pill` | 视图选择药丸 |
| `.collapsible-section-header` | 折叠面板头部 |
| `.collapsible-section-content` | 折叠面板内容 |
| `.execute-command-compact__header` | 执行命令压缩视图头部 |
| `.iframe-menu-host` | iframe 菜单宿主 |
| `.avatar-row-main` | 头像行 |
| `.avatar-container` | 头像容器 |

## CDP 端口

WorkBuddy 通过环境变量 `WORKBUDDY_REMOTE_DEBUGGING_PORT` 开启 CDP。

设置方式（macOS）：
```bash
# 当前 session
launchctl setenv WORKBUDDY_REMOTE_DEBUGGING_PORT 9222
export WORKBUDDY_REMOTE_DEBUGGING_PORT=9222

# 然后启动 WorkBuddy
open -a WorkBuddy
```

验证：
```bash
curl -s http://127.0.0.1:9222/json/version
```
