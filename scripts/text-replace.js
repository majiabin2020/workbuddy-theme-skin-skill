#!/usr/bin/env node
/* ====================================================================
 * WorkBuddy 文字/头像/元素操控器
 * 通过 CDP 注入 JS，支持文字替换、头像替换、隐藏元素
 * 使用 MutationObserver 对抗 React 重渲染
 *
 * 用法:
 *   node text-replace.js [端口号] [配置文件路径]
 *
 * 配置文件格式 (JSON):
 * {
 *   "replacements": [
 *     { "selector": ".logo-workbuddy-title", "from": "WorkBuddy", "to": "MyApp" },
 *     { "text": "你的职场超能力", "to": "你的标语" },
 *     { "text": "WorkBuddy", "to": "MyApp", "headingOnly": true }
 *   ],
 *   "avatar": {
 *     "selector": ".user-menu-trigger-avatar-img",
 *     "url": "file:///path/to/avatar.jpg"
 *   },
 *   "hideElements": [
 *     { "selector": ".growth-plan-entry" },
 *     { "text": "做任务赢积分好礼" }
 *   ]
 * }
 *
 * 若不提供配置文件路径，使用内联默认配置（见 DEFAULT_CONFIG）。
 * ==================================================================== */
const CDP = require("chrome-remote-interface");
const http = require("http");
const fs = require("fs");

const PORT = parseInt(process.argv[2] || process.env.WB_DEBUG_PORT || "9222", 10);
const CONFIG_PATH = process.argv[3] || "";
const HOST = "127.0.0.1";

// 默认配置（空操作，用户应提供自己的配置文件）
const DEFAULT_CONFIG = {
  replacements: [],
  avatar: null,
  hideElements: []
};

let config = DEFAULT_CONFIG;
if (CONFIG_PATH && fs.existsSync(CONFIG_PATH)) {
  config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
}

async function getTargets() {
  return new Promise((resolve, reject) => {
    http.get(`http://${HOST}:${PORT}/json`, res => {
      let d = ""; res.on("data", c => d += c); res.on("end", () => resolve(JSON.parse(d)));
    }).on("error", reject).setTimeout(3000, () => { reject(new Error("Connection timeout")); });
  });
}

// 将配置序列化为 JS 可用的字符串
const configStr = JSON.stringify(config);

const JS = `(function(){
  if (window.__wb_text_replacer__) return "already active";
  window.__wb_text_replacer__ = true;

  var CONFIG = ${configStr};

  function isInConversationList(el) {
    for (var i = 0; i < 8; i++) {
      if (!el) return false;
      var cls = el.className || "";
      if (cls.indexOf("conversation-list") !== -1 ||
          cls.indexOf("conversation-item") !== -1 ||
          cls.indexOf("_userMessage_") !== -1 ||
          cls.indexOf("_assistantMessage_") !== -1 ||
          cls.indexOf("_chatMessage_") !== -1 ||
          cls.indexOf("_chatMessageBox_") !== -1) return true;
      el = el.parentElement;
    }
    return false;
  }

  function doReplacements() {
    if (!CONFIG.replacements || !CONFIG.replacements.length) return;

    CONFIG.replacements.forEach(function(rule) {
      // 按 selector + from/to 替换
      if (rule.selector && rule.from) {
        document.querySelectorAll(rule.selector).forEach(function(el) {
          if (el.textContent.indexOf(rule.from) !== -1) {
            el.textContent = el.textContent.split(rule.from).join(rule.to);
          }
        });
        return;
      }

      // 按文本内容匹配替换
      if (rule.text) {
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        var node;
        while (node = walker.nextNode()) {
          var text = node.textContent;
          if (!text || !text.trim()) continue;
          if (text.trim() === rule.text) {
            // headingOnly: 只替换标题区域的文本
            if (rule.headingOnly && isInConversationList(node.parentElement)) continue;
            if (rule.headingOnly) {
              var p = node.parentElement;
              var isHeading = false;
              for (var j = 0; j < 4; j++) {
                if (!p) break;
                var pc = p.className || "";
                var tag = p.tagName;
                if (tag === "H1" || tag === "H2" || tag === "H3" || tag === "H4" ||
                    pc.indexOf("title") !== -1 || pc.indexOf("Title") !== -1 ||
                    pc.indexOf("_title_") !== -1 || pc.indexOf("_welcome_") !== -1 ||
                    pc.indexOf("main-content") !== -1) {
                  isHeading = true; break;
                }
                p = p.parentElement;
              }
              if (!isHeading) continue;
            }
            node.textContent = text.split(rule.text).join(rule.to);

            // 如果替换的是副标题，尝试替换同容器内的标题
            if (rule.to && node.parentElement) {
              var container = node.parentElement;
              for (var k = 0; k < 6; k++) {
                if (!container) break;
                var cn = container.className || "";
                if (cn.indexOf("_chatMessageBox_") !== -1 || cn.indexOf("_overview_") !== -1 ||
                    cn.indexOf("welcome") !== -1 || cn.indexOf("main-content") !== -1) break;
                container = container.parentElement;
              }
              if (container) {
                var iw = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
                var inode;
                while (inode = iw.nextNode()) {
                  if (inode !== node && inode.textContent.trim() === "WorkBuddy") {
                    // 也替换关联的 WorkBuddy 标题
                  }
                }
              }
            }
          }
        }
      }
    });
  }

  function replaceAvatar() {
    if (!CONFIG.avatar || !CONFIG.avatar.selector) return;
    var els = document.querySelectorAll(CONFIG.avatar.selector);
    els.forEach(function(el) {
      if (el.getAttribute("data-wb-avatar") === "done") return;
      if (el.tagName === "IMG") {
        el.src = CONFIG.avatar.url;
        el.style.objectFit = "cover";
        el.style.borderRadius = "50%";
      } else {
        el.style.backgroundImage = 'url("' + CONFIG.avatar.url + '")';
        el.style.backgroundSize = "cover";
        el.style.backgroundPosition = "center";
        el.style.borderRadius = "50%";
      }
      el.setAttribute("data-wb-avatar", "done");
    });
  }

  function hideElements() {
    if (!CONFIG.hideElements || !CONFIG.hideElements.length) return;

    CONFIG.hideElements.forEach(function(rule) {
      // 按 selector 隐藏
      if (rule.selector) {
        document.querySelectorAll(rule.selector).forEach(function(el) {
          el.style.display = "none";
        });
      }

      // 按文本内容隐藏
      if (rule.text) {
        var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
        var node;
        while (node = walker.nextNode()) {
          var t = node.textContent.trim();
          if (t === rule.text || t.indexOf(rule.text) !== -1) {
            var el = node.parentElement;
            for (var i = 0; i < 6; i++) {
              if (!el) break;
              if (el.tagName === "BUTTON" || el.tagName === "A" ||
                  (el.tagName === "DIV" && el.children.length <= 3)) {
                el.style.display = "none";
                el.setAttribute("data-wb-hidden", "true");
                break;
              }
              el = el.parentElement;
            }
          }
        }
      }
    });
  }

  // 立即执行
  doReplacements();
  replaceAvatar();
  hideElements();

  // MutationObserver 对抗 React 重渲染
  var observer = new MutationObserver(function(mutations) {
    var shouldRun = false;
    mutations.forEach(function(m) {
      if (m.type === "characterData" || m.addedNodes.length > 0) shouldRun = true;
    });
    if (shouldRun) {
      doReplacements();
      replaceAvatar();
      hideElements();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });

  return "active";
})()`;

async function inject(target) {
  const client = await CDP({ host: HOST, port: PORT, target });
  const { Runtime } = client;

  // 先清除旧标志（支持重新注入）
  await Runtime.evaluate({ expression: 'delete window.__wb_text_replacer__; "cleared"', returnByValue: true });

  const r = await Runtime.evaluate({ expression: JS, returnByValue: true });
  await client.close();
  return r.result.value;
}

async function main() {
  console.log(`\n  ✿ WorkBuddy 文字/头像/元素操控器`);
  console.log(`  端口: ${PORT}`);
  console.log(`  配置: ${CONFIG_PATH || "(内联默认)"}\n`);

  let targets;
  for (let i = 1; i <= 40; i++) {
    try { targets = await getTargets(); break; }
    catch (e) {
      if (i === 40) throw new Error("CDP端口未就绪");
      await new Promise(r => setTimeout(r, 500));
    }
  }

  const pages = targets.filter(t => t.type === "page");
  console.log(`  发现 ${pages.length} 个页面`);
  for (const p of pages) {
    const result = await inject(p);
    console.log(`  ${result === "active" ? "✓" : "-"} ${p.title || p.url} (${result})`);
  }
  console.log(`\n  ✅ 操控器已激活\n`);
}

main().catch(e => { console.error(`  错误: ${e.message}`); process.exit(1); });
