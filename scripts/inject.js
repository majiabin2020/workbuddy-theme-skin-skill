#!/usr/bin/env node
/* ====================================================================
 * WorkBuddy 主题 CSS 注入器
 * 通过 Chrome DevTools Protocol 连接 WorkBuddy 并注入 CSS
 *
 * 用法:
 *   node inject.js <css文件路径> [端口号]
 *
 * 环境变量:
 *   WB_DEBUG_PORT — CDP 端口（默认 9222）
 *
 * 依赖:
 *   chrome-remote-interface (npm install chrome-remote-interface)
 * ==================================================================== */
const CDP = require("chrome-remote-interface");
const fs = require("fs");
const http = require("http");

const CSS_PATH = process.argv[2];
const PORT = parseInt(process.argv[3] || process.env.WB_DEBUG_PORT || "9222", 10);
const HOST = "127.0.0.1";

if (!CSS_PATH || !fs.existsSync(CSS_PATH)) {
  console.error("用法: node inject.js <css文件路径> [端口号]");
  process.exit(1);
}

async function getTargets() {
  return new Promise((resolve, reject) => {
    http.get(`http://${HOST}:${PORT}/json`, res => {
      let d = ""; res.on("data", c => d += c); res.on("end", () => resolve(JSON.parse(d)));
    }).on("error", reject).setTimeout(3000, () => { reject(new Error("Connection timeout")); });
  });
}

async function inject(target, css) {
  const client = await CDP({ host: HOST, port: PORT, target });
  const { Runtime } = client;
  const script = [
    '(function(){var s=document.getElementById("__wb_custom_theme__");',
    'if(!s){s=document.createElement("style");s.id="__wb_custom_theme__";',
    '(document.head||document.documentElement).appendChild(s);}',
    `s.textContent=${JSON.stringify(css)};`,
    `console.log("[Theme] CSS injected:",${css.length},"chars");`,
    'return true;})()'
  ].join('');
  const r = await Runtime.evaluate({ expression: script, returnByValue: true });
  await client.close();
  return r.result.value === true;
}

async function main() {
  const themeName = CSS_PATH.split("/").slice(-2, -1)[0] || "custom";
  console.log(`\n  ✿ WorkBuddy 主题注入器 · ${themeName}`);
  console.log(`  CSS: ${CSS_PATH} (${(fs.statSync(CSS_PATH).size / 1024).toFixed(1)} KB)`);
  console.log(`  端口: ${PORT}\n`);

  const css = fs.readFileSync(CSS_PATH, "utf8");

  let targets;
  for (let i = 1; i <= 40; i++) {
    try { targets = await getTargets(); break; }
    catch (e) {
      if (i === 40) {
        console.error(`  ✗ CDP 端口 ${PORT} 未就绪`);
        console.error(`  请确认 WorkBuddy 已设置 WORKBUDDY_REMOTE_DEBUGGING_PORT=${PORT} 环境变量`);
        process.exit(1);
      }
      await new Promise(r => setTimeout(r, 500));
    }
  }

  const pages = targets.filter(t => t.type === "page");
  console.log(`  发现 ${pages.length} 个页面`);
  for (const p of pages) {
    const ok = await inject(p, css);
    console.log(`  ${ok ? "✓" : "✗"} ${p.title || p.url}`);
  }
  console.log(`\n  ✅ 注入完成\n`);
}

main().catch(e => { console.error(`  错误: ${e.message}`); process.exit(1); });
