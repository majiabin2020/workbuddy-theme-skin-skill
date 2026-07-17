#!/usr/bin/env node
/* ====================================================================
 * WorkBuddy DOM 探查工具
 * 通过 CDP 连接 WorkBuddy，探查实际 DOM 结构和计算样式
 * 用于发现新的类名、验证 CSS 注入效果、调试主题问题
 *
 * 用法:
 *   node inspect_dom.js [端口号]
 *
 * 模式:
 *   默认 — 列出所有可见元素的 class、tag、尺寸、背景色
 *   --styles <选择器> — 查看指定元素的详细计算样式
 *   --find <文本> — 查找包含指定文本的元素
 *   --bg — 检查背景图加载状态
 * ==================================================================== */
const CDP = require("chrome-remote-interface");
const http = require("http");

const PORT = parseInt(process.argv[2] || process.env.WB_DEBUG_PORT || "9222", 10);
const HOST = "127.0.0.1";

// 解析参数
const args = process.argv.slice(2).filter(a => !a.match(/^\d+$/));
const mode = args[0] || "";
const param = args[1] || "";

async function getTargets() {
  return new Promise((resolve, reject) => {
    http.get(`http://${HOST}:${PORT}/json`, res => {
      let d = ""; res.on("data", c => d += c); res.on("end", () => resolve(JSON.parse(d)));
    }).on("error", reject).setTimeout(3000, () => { reject(new Error("Connection timeout")); });
  });
}

async function main() {
  let targets;
  try { targets = await getTargets(); }
  catch (e) { console.error("CDP 端口未就绪:", e.message); process.exit(1); }

  const page = targets.find(t => t.type === "page");
  if (!page) { console.error("未找到页面"); process.exit(1); }

  const client = await CDP({ host: HOST, port: PORT, target: page });
  const { Runtime } = client;

  let expr;

  if (mode === "--styles" && param) {
    // 查看指定选择器的详细样式
    expr = `
      (function(){
        var el = document.querySelector(${JSON.stringify(param)});
        if (!el) return "NOT FOUND: " + ${JSON.stringify(param)};
        var cs = getComputedStyle(el);
        var rect = el.getBoundingClientRect();
        var props = ["background", "backgroundColor", "backgroundImage", "backgroundSize",
                     "backgroundPosition", "color", "border", "borderColor",
                     "backdropFilter", "display", "visibility", "opacity",
                     "width", "height", "fontSize", "fontFamily"];
        var result = "Element: " + el.tagName + "." + (el.className||"").split(" ")[0] + "\\n";
        result += "Rect: " + rect.width + "x" + rect.height + " @ (" + rect.x + "," + rect.y + ")\\n\\n";
        props.forEach(function(p){
          result += p + ": " + cs[p] + "\\n";
        });
        return result;
      })()
    `;
  } else if (mode === "--find" && param) {
    // 查找包含指定文本的元素
    expr = `
      (function(){
        var results = [];
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        var n;
        while (n = walker.nextNode()) {
          var t = n.textContent.trim();
          if (t.indexOf(${JSON.stringify(param)}) !== -1) {
            var p = n.parentElement;
            var gp = p ? p.parentElement : null;
            results.push("TEXT='" + t.substring(0,40) + "' | parent=" + p.tagName + "." + (p.className||"").split(" ")[0] + " | gp=" + (gp?gp.tagName+"."+(gp.className||"").split(" ")[0]:""));
          }
        }
        return results.length ? results.join("\\n") : "NOT FOUND";
      })()
    `;
  } else if (mode === "--bg") {
    // 检查背景图
    expr = `
      (function(){
        var main = document.querySelector('.main-content--chat') || document.querySelector('.main-content');
        if (!main) return "main-content NOT FOUND";
        var cs = getComputedStyle(main);
        var rect = main.getBoundingClientRect();
        return JSON.stringify({
          backgroundImage: cs.backgroundImage,
          backgroundColor: cs.backgroundColor,
          backgroundSize: cs.backgroundSize,
          backgroundPosition: cs.backgroundPosition,
          backgroundRepeat: cs.backgroundRepeat,
          rect: { w: rect.width, h: rect.height }
        }, null, 2);
      })()
    `;
  } else {
    // 默认: 列出所有可见元素
    expr = `
      (function(){
        var results = [];
        var seen = {};
        document.querySelectorAll('*').forEach(function(el){
          if (el.offsetParent === null && el.tagName !== 'BODY') return;
          var cls = (el.className || "").toString().split(" ").filter(function(c){return c.length > 2;});
          if (!cls.length) return;
          var key = el.tagName + "." + cls[0];
          if (seen[key]) return;
          seen[key] = true;
          var cs = getComputedStyle(el);
          var rect = el.getBoundingClientRect();
          if (rect.width < 10 || rect.height < 10) return;
          results.push(
            el.tagName.toLowerCase() + " ." + cls[0] +
            " | " + Math.round(rect.width) + "x" + Math.round(rect.height) +
            " | bg=" + cs.backgroundColor +
            " | text=" + el.textContent.trim().substring(0,20)
          );
        });
        return results.slice(0, 200).join("\\n");
      })()
    `;
  }

  const r = await Runtime.evaluate({ expression: expr, returnByValue: true });
  console.log(r.result.value);
  await client.close();
}

main().catch(e => { console.error("错误:", e.message); process.exit(1); });
