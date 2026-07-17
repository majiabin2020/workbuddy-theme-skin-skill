#!/bin/bash
# ====================================================================
# WorkBuddy 主题启动器模板
# 用法:
#   ./launcher.sh           启动 WorkBuddy 并注入主题
#   ./launcher.sh inject    仅注入（不重启 WorkBuddy）
#   ./launcher.sh restore   恢复原版 WorkBuddy（无主题）
#
# 使用前请修改下方配置变量以匹配你的环境
# ====================================================================
set -e

# ═══════════════════════════════════════════════════════════════════
# 配置区 — 请根据你的环境修改
# ═══════════════════════════════════════════════════════════════════

THEME_NAME="my-theme"                                              # 主题名称
THEME_DIR="$HOME/.workbuddy/themes/$THEME_NAME"                    # 主题目录
WB_APP="/Applications/WorkBuddy.app"                               # WorkBuddy 安装路径
WB_EXEC="$WB_APP/Contents/MacOS/Electron"                          # WorkBuddy 可执行文件
DEBUG_PORT="${WB_DEBUG_PORT:-9222}"                                # CDP 调试端口

# Node.js 路径（使用 WorkBuddy 自带 managed Node 或系统 Node）
NODE_BIN="${NODE_BIN:-node}"                                       # node 可执行文件路径
NODE_PATH="${NODE_PATH:-}"                                         # node_modules 路径（chrome-remote-interface 所在位置）

# 主题文件
THEME_CSS="$THEME_DIR/theme.css"                                   # CSS 文件
INJECT_JS=""                                                       # CDP 注入器脚本路径（留空则跳过 CSS 注入）
TEXT_REPLACE_JS=""                                                 # 文字替换脚本路径（留空则跳过）
TEXT_REPLACE_CONFIG=""                                             # 文字替换配置文件路径（可选）

# ═══════════════════════════════════════════════════════════════════
# 以下为脚本逻辑，一般不需要修改
# ═══════════════════════════════════════════════════════════════════

# 颜色输出
BOLD="\033[1m"; DIM="\033[2m"; RESET="\033[0m"
C1="\033[38;5;180m"; GREEN="\033[38;5;108m"; RED="\033[38;5;131m"

log()  { echo -e "${C1}▸${RESET} $1"; }
ok()   { echo -e "${GREEN}✓${RESET} $1"; }
err()  { echo -e "${RED}✗${RESET} $1" >&2; }
head() { echo -e "\n${BOLD}${C1}╭─ $1${RESET}"; }

is_wb_running() {
  pgrep -f "WorkBuddy.app/Contents/MacOS" >/dev/null 2>&1
}

kill_wb() {
  if is_wb_running; then
    log "关闭现有 WorkBuddy 进程..."
    pkill -9 -f "WorkBuddy.app/Contents/MacOS" 2>/dev/null || true
    pkill -9 -f "Electron Framework.framework/Helpers/chrome_crashpad" 2>/dev/null || true
    sleep 2
    ok "已关闭"
  fi
}

set_cdp_env() {
  launchctl setenv WORKBUDDY_REMOTE_DEBUGGING_PORT "$DEBUG_PORT" 2>/dev/null || true
  export WORKBUDDY_REMOTE_DEBUGGING_PORT="$DEBUG_PORT"
}

clear_cdp_env() {
  launchctl unsetenv WORKBUDDY_REMOTE_DEBUGGING_PORT 2>/dev/null || true
  unset WORKBUDDY_REMOTE_DEBUGGING_PORT
}

start_wb() {
  head "启动 WorkBuddy (CDP 端口: $DEBUG_PORT)"
  if [ ! -d "$WB_APP" ]; then
    err "未找到 WorkBuddy.app"
    exit 1
  fi
  set_cdp_env
  ok "环境变量 WORKBUDDY_REMOTE_DEBUGGING_PORT=$DEBUG_PORT"
  open -a "$WB_APP" 2>&1
  ok "WorkBuddy 启动命令已发送"
}

wait_cdp() {
  log "等待 CDP 端口 $DEBUG_PORT..."
  for i in $(seq 1 40); do
    if curl -s "http://127.0.0.1:$DEBUG_PORT/json/version" >/dev/null 2>&1; then
      ok "CDP 端口就绪"
      return 0
    fi
    sleep 0.5
  done
  err "CDP 端口超时 — 环境变量可能未传递"
  err "请尝试从 Finder 双击 .app bundle 启动"
  return 1
}

do_inject() {
  head "注入主题: $THEME_NAME"

  # 注入 CSS
  if [ -n "$INJECT_JS" ] && [ -f "$THEME_CSS" ]; then
    [ -f "$INJECT_JS" ] || { err "未找到 inject.js: $INJECT_JS"; exit 1; }
    wait_cdp || exit 1
    log "注入 CSS..."
    WB_DEBUG_PORT="$DEBUG_PORT" NODE_PATH="$NODE_PATH" \
      "$NODE_BIN" "$INJECT_JS" "$THEME_CSS" "$DEBUG_PORT" 2>&1
  fi

  # 注入文字替换
  if [ -n "$TEXT_REPLACE_JS" ] && [ -f "$TEXT_REPLACE_JS" ]; then
    log "注入文字替换..."
    if [ -n "$TEXT_REPLACE_CONFIG" ] && [ -f "$TEXT_REPLACE_CONFIG" ]; then
      WB_DEBUG_PORT="$DEBUG_PORT" NODE_PATH="$NODE_PATH" \
        "$NODE_BIN" "$TEXT_REPLACE_JS" "$DEBUG_PORT" "$TEXT_REPLACE_CONFIG" 2>&1
    else
      WB_DEBUG_PORT="$DEBUG_PORT" NODE_PATH="$NODE_PATH" \
        "$NODE_BIN" "$TEXT_REPLACE_JS" "$DEBUG_PORT" 2>&1
    fi
  fi

  ok "主题注入完成 ✓"
}

do_restore() {
  head "恢复原版 WorkBuddy"
  clear_cdp_env
  kill_wb
  log "启动原版 WorkBuddy..."
  open -a "$WB_APP" 2>&1
  ok "已恢复（无主题）"
}

show_banner() {
  echo -e "${BOLD}${C1}"
  cat <<BANNER
   ╭───────────────────────────────────────╮
   │  ✿  ${THEME_NAME}  ·  WorkBuddy 主题  │
   ╰───────────────────────────────────────╯
BANNER
  echo -e "${RESET}${DIM}   提示: 双击 .app 启动最稳定${RESET}"
  echo ""
}

show_banner
case "${1:-start}" in
  inject|i)
    do_inject
    ;;
  restore|r)
    do_restore
    ;;
  start|s|"")
    kill_wb
    start_wb
    do_inject
    echo ""
    ok "全部完成 ✓  Enjoy."
    echo -e "${DIM}  恢复原版: bash $0 restore${RESET}\n"
    ;;
  *)
    err "用法: $0 [start|inject|restore]"
    exit 1
    ;;
esac
