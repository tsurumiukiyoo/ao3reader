// ==UserScript==
// @name         ao3reader
// @namespace    https://archiveofourown.org/
// @version      3.1.0
// @description  可拖动玻璃悬浮按钮：过滤折叠与隐藏、列表内嵌搜索排序、阅读队列与追更检查、独立排序搜索、官方全本下载与正文排版
// @author       tsurumiukiyo
// @match        https://archiveofourown.org/*
// @match        https://*.archiveofourown.org/*
// @match        https://archiveofourown.gay/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @grant        GM_xmlhttpRequest
// @grant        GM_download
// @run-at       document-idle
// @noframes
// ==/UserScript==
(function () {
  'use strict';
  if (window.__AO3CR_USERSCRIPT_LOADED__ || document.getElementById("ao3cr-dock")) return;
  window.__AO3CR_USERSCRIPT_LOADED__ = true;
  const USERSCRIPT_CSS = "/* ao3reader - 中性透明玻璃界面 */\n:root {\n  --ao3reader-glass: rgba(255, 255, 255, 0.56);\n  --ao3reader-glass-strong: rgba(255, 255, 255, 0.74);\n  --ao3reader-border: rgba(255, 255, 255, 0.68);\n  --ao3reader-line: rgba(30, 30, 30, 0.10);\n  --ao3reader-text: #262626;\n  --ao3reader-muted: #6b6b6b;\n  --ao3reader-active: rgba(34, 34, 34, 0.86);\n  --ao3reader-danger: #b42318;\n  --ao3reader-blur: blur(20px) saturate(150%);\n  --ao3reader-shadow: 0 8px 28px rgba(0, 0, 0, 0.10);\n}\n\n/* 可拖动透明玻璃按钮 */\n.ao3reader-dock {\n  position: fixed;\n  left: 0;\n  top: 0;\n  z-index: 2147483001;\n  width: 38px;\n  height: 38px;\n  padding: 0;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  border: 1px solid var(--ao3reader-border);\n  border-radius: 12px;\n  background: var(--ao3reader-glass);\n  backdrop-filter: var(--ao3reader-blur);\n  -webkit-backdrop-filter: var(--ao3reader-blur);\n  box-shadow: var(--ao3reader-shadow);\n  color: var(--ao3reader-text);\n  cursor: grab;\n  touch-action: none;\n  user-select: none;\n  transition: left 0.22s cubic-bezier(0.2, 0.8, 0.2, 1), top 0.22s cubic-bezier(0.2, 0.8, 0.2, 1), background 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease;\n}\n.ao3reader-dock:hover {\n  background: var(--ao3reader-glass-strong);\n  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.14);\n}\n.ao3reader-dock:active, .ao3reader-dock.is-dragging { cursor: grabbing; transform: scale(1.04); transition: none; }\n.ao3reader-dock.is-disabled { opacity: 0.55; }\n.ao3reader-dock.is-under-drawer { opacity: 0; pointer-events: none; }\n.ao3reader-dock.is-snapped { opacity: 0.3; }\n.ao3reader-dock.is-idle { opacity: 0.24; }\n.ao3reader-dock.is-active,\n.ao3reader-dock.is-snapped:hover,\n.ao3reader-dock.is-snapped:focus-visible,\n.ao3reader-dock.is-idle:hover,\n.ao3reader-dock.is-idle:focus-visible { opacity: 1; }\n.ao3reader-dock-badge {\n  position: absolute;\n  top: -5px;\n  right: -5px;\n  min-width: 17px;\n  height: 17px;\n  padding: 0 4px;\n  border-radius: 999px;\n  background: var(--ao3reader-active);\n  border: 1px solid rgba(255, 255, 255, 0.8);\n  color: #fff;\n  font: 700 10px/15px -apple-system, BlinkMacSystemFont, \"Segoe UI\", \"PingFang SC\", sans-serif;\n  text-align: center;\n}\n\n/* 抽屉 */\n.ao3reader-drawer {\n  position: fixed;\n  top: 14px;\n  right: 14px;\n  bottom: calc(14px + var(--ao3reader-kb-inset, 0px));\n  width: 448px;\n  max-width: calc(100vw - 28px);\n  z-index: 2147483002;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  font: 13px/1.5 -apple-system, BlinkMacSystemFont, \"Segoe UI\", \"PingFang SC\", \"Microsoft YaHei\", sans-serif;\n  color: var(--ao3reader-text);\n  transform: translateX(calc(100% + 40px));\n  opacity: 0;\n  pointer-events: none;\n  transition: transform 0.24s ease, opacity 0.2s ease;\n}\n.ao3reader-drawer.is-open { transform: translateX(0); opacity: 1; pointer-events: auto; }\n\n/* 同心圆角玻璃卡片 */\n.ao3reader-card {\n  background: var(--ao3reader-glass);\n  backdrop-filter: var(--ao3reader-blur);\n  -webkit-backdrop-filter: var(--ao3reader-blur);\n  border: 1px solid var(--ao3reader-border);\n  border-radius: 14px;\n  box-shadow: var(--ao3reader-shadow);\n  padding: 12px;\n}\n.ao3reader-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 8px 10px 8px 14px;\n  flex: none;\n}\n.ao3reader-brand {\n  font: 700 15px/1 -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif;\n  letter-spacing: -0.02em;\n  color: var(--ao3reader-text);\n}\n.ao3reader-head-actions { display: flex; gap: 4px; }\n\n.ao3reader-icon-btn {\n  width: 28px;\n  height: 28px;\n  flex: none;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 0;\n  background: rgba(255, 255, 255, 0.55);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 8px;\n  color: var(--ao3reader-muted);\n  font: 500 17px/1 inherit;\n  cursor: pointer;\n}\n.ao3reader-icon-btn.sm { width: 24px; height: 24px; border-radius: 6px; font-size: 14px; }\n.ao3reader-icon-btn:hover { background: rgba(255, 255, 255, 0.9); color: var(--ao3reader-text); }\n.ao3reader-icon-btn.is-active { background: var(--ao3reader-active); border-color: var(--ao3reader-active); color: #fff; }\n\n.ao3reader-tabs {\n  display: grid;\n  grid-template-columns: repeat(6, 1fr);\n  gap: 3px;\n  padding: 5px;\n  flex: none;\n}\n.ao3reader-tab {\n  background: transparent;\n  border: 1px solid transparent;\n  border-radius: 9px;\n  padding: 7px 2px;\n  color: var(--ao3reader-muted);\n  font: 600 12px/1.2 inherit;\n  cursor: pointer;\n}\n.ao3reader-tab:hover { background: rgba(255, 255, 255, 0.6); color: var(--ao3reader-text); }\n.ao3reader-tab.is-active { background: var(--ao3reader-active); color: #fff; }\n\n.ao3reader-body { flex: 1; overflow-y: auto; padding: 2px 4px 12px 2px; }\n.ao3reader-body::-webkit-scrollbar { width: 6px; }\n.ao3reader-body::-webkit-scrollbar-thumb { background: rgba(0, 0, 0, 0.14); border-radius: 999px; }\n.ao3reader-pane { display: none; flex-direction: column; gap: 8px; }\n.ao3reader-pane.is-active { display: flex; }\n.ao3reader-card h3, .ao3reader-lane-head h4 {\n  margin: 0;\n  font-size: 13px;\n  font-weight: 600;\n  color: var(--ao3reader-text);\n  letter-spacing: 0;\n}\n.ao3reader-card-title {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  margin-bottom: 8px;\n  min-height: 28px;\n}\n.ao3reader-card > h3 { margin-bottom: 8px; }\n.ao3reader-info { display: inline-flex; color: var(--ao3reader-muted); cursor: help; }\n.ao3reader-status { font-size: 11px; color: var(--ao3reader-muted); margin-top: 6px; min-height: 14px; }\n.ao3reader-count {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 20px;\n  height: 18px;\n  padding: 0 6px;\n  border-radius: 999px;\n  background: rgba(0, 0, 0, 0.07);\n  color: var(--ao3reader-muted);\n  font: 600 11px/1 inherit;\n}\n.ao3reader-text-btn {\n  background: none;\n  border: none;\n  padding: 2px 4px;\n  color: var(--ao3reader-muted);\n  font: 500 12px inherit;\n  cursor: pointer;\n}\n.ao3reader-text-btn:hover { color: var(--ao3reader-text); }\n.ao3reader-text-btn.is-active { color: var(--ao3reader-text); font-weight: 600; }\n.ao3reader-text-btn.danger:hover { color: var(--ao3reader-danger); }\n\n/* 表单 */\n.ao3reader-form { display: flex; flex-direction: column; gap: 8px; }\n.ao3reader-row { display: flex; gap: 6px; align-items: flex-end; }\n.ao3reader-grow { flex: 1; min-width: 0; }\n.ao3reader-field, .ao3reader-form label {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  font-size: 11px;\n  font-weight: 500;\n  color: var(--ao3reader-muted);\n  flex: 1;\n  min-width: 0;\n}\n.ao3reader-inline {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: 12px;\n  color: var(--ao3reader-muted);\n  cursor: pointer;\n  white-space: nowrap;\n}\n.ao3reader-field input, .ao3reader-form input, .ao3reader-row select,\n.ao3reader-row input, .ao3reader-full-input, .ao3reader-cond-body input,\n.ao3reader-cond-body select, .ao3reader-card > textarea {\n  width: 100%;\n  min-width: 0;\n  box-sizing: border-box;\n  background: rgba(255, 255, 255, 0.66);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 8px;\n  padding: 6px 8px;\n  font: inherit;\n  font-size: 12px;\n  color: var(--ao3reader-text);\n}\n.ao3reader-field input:focus, .ao3reader-form input:focus, .ao3reader-row select:focus,\n.ao3reader-row input:focus, .ao3reader-full-input:focus, .ao3reader-card > textarea:focus {\n  outline: 2px solid rgba(0, 0, 0, 0.18);\n  outline-offset: 0;\n}\n.ao3reader-card > textarea { resize: vertical; font-family: ui-monospace, Menlo, monospace; font-size: 11px; }\n.ao3reader-inline input[type=\"checkbox\"], .ao3reader-toggles input[type=\"checkbox\"],\n.ao3reader-rule input[type=\"checkbox\"], .ao3reader-cond-head input { width: auto; flex: none; }\n\n.ao3reader-btn-row { display: flex; gap: 6px; flex-wrap: wrap; }\n.ao3reader-btn {\n  flex: 1;\n  min-width: 0;\n  background: rgba(255, 255, 255, 0.66);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 8px;\n  padding: 7px 9px;\n  color: var(--ao3reader-text);\n  font: 600 12px/1.2 inherit;\n  cursor: pointer;\n  white-space: nowrap;\n}\n.ao3reader-btn:hover { background: rgba(255, 255, 255, 0.92); }\n.ao3reader-btn.primary { background: var(--ao3reader-active); border-color: var(--ao3reader-active); color: #fff; }\n.ao3reader-btn.primary:hover { background: #111; }\n.ao3reader-btn.is-active { background: var(--ao3reader-active); border-color: var(--ao3reader-active); color: #fff; }\n.ao3reader-btn.danger { color: var(--ao3reader-danger); }\n.ao3reader-btn.sm { flex: 0 1 auto; display: inline-flex; align-items: center; justify-content: center; gap: 4px; padding: 6px 9px; font-size: 11px; }\n\n.ao3reader-seg {\n  display: flex;\n  gap: 3px;\n  padding: 3px;\n  background: rgba(0, 0, 0, 0.05);\n  border-radius: 9px;\n}\n.ao3reader-seg-btn {\n  flex: 1;\n  background: transparent;\n  border: none;\n  border-radius: 6px;\n  padding: 5px 8px;\n  color: var(--ao3reader-muted);\n  font: 600 12px/1.2 inherit;\n  cursor: pointer;\n  white-space: nowrap;\n}\n.ao3reader-seg { min-width: 0; }\n.ao3reader-seg-btn { min-width: 0; white-space: nowrap; }\n.ao3reader-seg-btn:hover { color: var(--ao3reader-text); }\n.ao3reader-seg-btn.is-active { background: var(--ao3reader-active); color: #fff; }\n\n/* 规则列表 */\n.ao3reader-list { display: flex; flex-direction: column; gap: 4px; margin-top: 7px; max-height: 240px; overflow-y: auto; }\n.ao3reader-rule {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  background: rgba(255, 255, 255, 0.5);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 8px;\n  padding: 5px 6px;\n}\n.ao3reader-pill {\n  flex: none;\n  background: rgba(0, 0, 0, 0.06);\n  border-radius: 6px;\n  padding: 2px 6px;\n  font-size: 10px;\n  font-weight: 500;\n  color: var(--ao3reader-muted);\n  white-space: nowrap;\n}\n.ao3reader-rule-val { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; }\n\n/* 队列看板 */\n.ao3reader-kanban {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 6px;\n  align-items: start;\n}\n.ao3reader-lane {\n  background: var(--ao3reader-glass);\n  backdrop-filter: var(--ao3reader-blur);\n  -webkit-backdrop-filter: var(--ao3reader-blur);\n  border: 1px solid var(--ao3reader-border);\n  border-radius: 14px;\n  box-shadow: var(--ao3reader-shadow);\n  padding: 8px;\n  min-height: 180px;\n}\n.ao3reader-lane-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 4px;\n  margin-bottom: 7px;\n  padding: 0 2px;\n}\n.ao3reader-lane-head h4 { font-size: 12px; }\n.ao3reader-lane-list { display: flex; flex-direction: column; gap: 6px; max-height: 52vh; overflow-y: auto; }\n.ao3reader-qcard {\n  position: relative;\n  background: rgba(255, 255, 255, 0.68);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 9px;\n  padding: 7px;\n}\n.ao3reader-qcard-title {\n  font-size: 11px;\n  font-weight: 600;\n  line-height: 1.35;\n  display: -webkit-box;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n  word-break: break-word;\n  color: inherit;\n  text-decoration: none;\n  cursor: pointer;\n}\n.ao3reader-qcard-title:hover { color: var(--ao3reader-text); text-decoration: underline; }\n.ao3reader-qcard-meta { margin-top: 3px; font-size: 10px; color: var(--ao3reader-muted); }\n.ao3reader-qbadge {\n  display: inline-block;\n  margin-top: 4px;\n  background: var(--ao3reader-active);\n  color: #fff;\n  border-radius: 6px;\n  padding: 1px 5px;\n  font-size: 10px;\n}\n.ao3reader-qcard-actions { display: flex; gap: 3px; margin-top: 6px; flex-wrap: wrap; }\n\n/* 搜索 */\n.ao3reader-chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }\n.ao3reader-chip {\n  background: rgba(0, 0, 0, 0.06);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 999px;\n  padding: 3px 9px;\n  color: var(--ao3reader-text);\n  font-size: 11px;\n  cursor: pointer;\n  max-width: 100%;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.ao3reader-chip:hover { background: var(--ao3reader-active); border-color: var(--ao3reader-active); color: #fff; }\n.ao3reader-sort-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }\n.ao3reader-sort-btn {\n  background: rgba(255, 255, 255, 0.62);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 8px;\n  padding: 6px 3px;\n  font-size: 11px;\n  color: var(--ao3reader-text);\n  cursor: pointer;\n}\n.ao3reader-sort-btn.is-active { background: var(--ao3reader-active); border-color: var(--ao3reader-active); color: #fff; font-weight: 600; }\n.ao3reader-dir { width: 88px; margin-top: 8px; }\n.ao3reader-conds { display: flex; flex-direction: column; gap: 4px; }\n.ao3reader-cond { border: 1px solid var(--ao3reader-line); border-radius: 8px; padding: 5px 8px; background: rgba(255, 255, 255, 0.42); }\n.ao3reader-cond.is-on { border-color: rgba(0, 0, 0, 0.32); background: rgba(255, 255, 255, 0.84); }\n.ao3reader-cond-head { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; cursor: pointer; }\n.ao3reader-cond-body { display: none; gap: 5px; align-items: center; margin-top: 6px; }\n.ao3reader-cond.is-on .ao3reader-cond-body { display: flex; }\n.ao3reader-cond-body input[type=\"number\"], .ao3reader-cond-body input[type=\"date\"] { width: 46%; }\n.ao3reader-cond-body span { color: var(--ao3reader-muted); }\n.ao3reader-cond-body label { font-size: 11px; font-weight: 400; }\n\n/* 排版 */\n.ao3reader-slider { margin-bottom: 10px; }\n.ao3reader-slider label { display: flex; justify-content: space-between; font-size: 12px; color: var(--ao3reader-muted); margin-bottom: 3px; }\n.ao3reader-slider b { color: var(--ao3reader-text); font-weight: 600; }\n.ao3reader-slider input[type=\"range\"] { width: 100%; accent-color: #3a3a3a; }\n.ao3reader-theme-row { margin: 8px 0; }\n\n.ao3reader-toggles { display: flex; flex-direction: column; gap: 8px; }\n.ao3reader-toggles label { display: flex; align-items: center; gap: 8px; font-size: 12px; cursor: pointer; }\n.ao3reader-toggles input { width: 16px; height: 16px; accent-color: #3a3a3a; }\n\n/* 提示 */\n.ao3reader-toast {\n  position: fixed;\n  left: 50%;\n  bottom: calc(22px + var(--ao3reader-kb-inset, 0px));\n  transform: translateX(-50%) translateY(12px);\n  z-index: 2147483003;\n  display: none;\n  background: rgba(32, 32, 32, 0.88);\n  backdrop-filter: blur(12px);\n  color: #fff;\n  border-radius: 10px;\n  padding: 7px 14px;\n  font-size: 12px;\n  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.22);\n}\n.ao3reader-toast.is-show { display: block; }\n\n/* 列表页内嵌搜索排序条 */\n.ao3reader-inline-bar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  box-sizing: border-box;\n  max-width: 100%;\n  margin: 0 0 12px;\n  padding: 8px;\n  background: var(--ao3reader-glass);\n  backdrop-filter: var(--ao3reader-blur);\n  -webkit-backdrop-filter: var(--ao3reader-blur);\n  border: 1px solid var(--ao3reader-border);\n  border-radius: 14px;\n  box-shadow: var(--ao3reader-shadow);\n  font: 13px/1.4 -apple-system, BlinkMacSystemFont, \"Segoe UI\", \"PingFang SC\", sans-serif;\n  color: var(--ao3reader-text);\n}\n.ao3reader-inline-search {\n  flex: 1 1 200px;\n  max-width: 420px;\n  min-width: 0;\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  padding: 0 9px;\n  background: rgba(255, 255, 255, 0.66);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 9px;\n  color: var(--ao3reader-muted);\n}\n.ao3reader-inline-search svg { flex: none; }\n.ao3reader-inline-search input {\n  flex: 1;\n  min-width: 0;\n  width: 100%;\n  border: none;\n  outline: none;\n  background: transparent;\n  padding: 6px 0;\n  font: inherit;\n  font-size: 12px;\n  color: var(--ao3reader-text);\n}\n.ao3reader-inline-bar > select {\n  flex: 0 1 auto;\n  min-width: 0;\n  max-width: 100%;\n  background: rgba(255, 255, 255, 0.66);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 9px;\n  padding: 6px 8px;\n  font: inherit;\n  font-size: 12px;\n  color: var(--ao3reader-text);\n}\n.ao3reader-inline-all {\n  flex: none;\n  background: rgba(255, 255, 255, 0.66);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 9px;\n  padding: 6px 10px;\n  font: 600 12px inherit;\n  color: var(--ao3reader-text);\n  cursor: pointer;\n  white-space: nowrap;\n}\n.ao3reader-inline-all:hover { background: rgba(255, 255, 255, 0.94); }\n\n/* 折叠与仍然显示 */\nli.work.blurb.ao3cr-collapsed,\nli.bookmark.blurb.ao3cr-collapsed { position: relative; }\nli.work.blurb.ao3cr-collapsed > *:not(.ao3cr-collapsed-bar),\nli.bookmark.blurb.ao3cr-collapsed > *:not(.ao3cr-collapsed-bar) { display: none !important; }\n.ao3cr-collapsed-bar {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 7px 10px;\n  background: var(--ao3reader-glass);\n  backdrop-filter: var(--ao3reader-blur);\n  -webkit-backdrop-filter: var(--ao3reader-blur);\n  border: 1px solid var(--ao3reader-border);\n  border-radius: 12px;\n  font: 12px/1.4 -apple-system, BlinkMacSystemFont, \"Segoe UI\", \"PingFang SC\", sans-serif;\n  color: var(--ao3reader-text);\n}\n.ao3cr-collapsed-label {\n  flex: none;\n  background: rgba(0, 0, 0, 0.08);\n  border-radius: 6px;\n  padding: 2px 6px;\n  font-size: 10px;\n  color: var(--ao3reader-muted);\n  max-width: 140px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.ao3cr-collapsed-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--ao3reader-muted); }\n.ao3cr-reveal-one {\n  flex: none;\n  background: rgba(255, 255, 255, 0.72);\n  border: 1px solid var(--ao3reader-line);\n  border-radius: 8px;\n  padding: 4px 9px;\n  font: 600 11px/1.3 inherit;\n  color: var(--ao3reader-text);\n  cursor: pointer;\n}\n.ao3cr-reveal-one:hover { background: var(--ao3reader-active); border-color: var(--ao3reader-active); color: #fff; }\nli.work.blurb.ao3cr-revealed,\nli.bookmark.blurb.ao3cr-revealed {\n  position: relative;\n  opacity: 0.5;\n  outline: 1px dashed rgba(0, 0, 0, 0.28);\n  outline-offset: 3px;\n}\nli.work.blurb.ao3cr-revealed > .ao3cr-reveal-one,\nli.bookmark.blurb.ao3cr-revealed > .ao3cr-reveal-one {\n  position: absolute;\n  top: 8px;\n  right: 8px;\n  z-index: 4;\n}\n\n@media (max-width: 620px) {\n  .ao3reader-inline-bar { gap: 6px; padding: 7px; }\n  .ao3reader-inline-search { flex: 1 1 100%; max-width: none; }\n  .ao3reader-inline-bar > select { flex: 1 1 auto; }\n}\n\n@media (max-width: 520px) {\n  .ao3reader-drawer { top: 8px; right: 8px; bottom: 8px; left: 8px; width: auto; max-width: none; }\n  .ao3reader-tabs { gap: 2px; padding: 4px; }\n  .ao3reader-tab { padding: 7px 0; font-size: 11px; }\n  .ao3reader-lane { padding: 6px; }\n  .ao3reader-lane-head h4 { font-size: 11px; }\n  .ao3reader-qcard { padding: 6px; }\n  .ao3reader-qcard-actions { gap: 2px; }\n}\n\n/* 皮肤下的插件界面适配 */\nhtml.ao3cr-theme-paper {\n  --ao3reader-glass: rgba(250, 244, 230, 0.66);\n  --ao3reader-glass-strong: rgba(250, 244, 230, 0.86);\n  --ao3reader-border: rgba(255, 255, 255, 0.7);\n}\nhtml.ao3cr-theme-night {\n  --ao3reader-glass: rgba(40, 36, 34, 0.76);\n  --ao3reader-glass-strong: rgba(50, 45, 42, 0.9);\n  --ao3reader-border: rgba(255, 255, 255, 0.14);\n  --ao3reader-line: rgba(255, 255, 255, 0.14);\n  --ao3reader-text: #ece5de;\n  --ao3reader-muted: #a9a09a;\n  --ao3reader-active: rgba(230, 222, 213, 0.9);\n  --ao3reader-danger: #f08a7e;\n  --ao3reader-shadow: 0 8px 28px rgba(0, 0, 0, 0.4);\n}\nhtml.ao3cr-theme-night .ao3reader-icon-btn,\nhtml.ao3cr-theme-night .ao3reader-inline-search,\nhtml.ao3cr-theme-night .ao3reader-inline-bar > select,\nhtml.ao3cr-theme-night .ao3reader-inline-all,\nhtml.ao3cr-theme-night .ao3reader-btn,\nhtml.ao3cr-theme-night .ao3reader-seg-btn,\nhtml.ao3cr-theme-night .ao3reader-sort-btn,\nhtml.ao3cr-theme-night .ao3reader-chip,\nhtml.ao3cr-theme-night .ao3reader-qcard,\nhtml.ao3cr-theme-night .ao3reader-rule,\nhtml.ao3cr-theme-night .ao3reader-cond,\nhtml.ao3cr-theme-night .ao3reader-cond.is-on,\nhtml.ao3cr-theme-night .ao3reader-field input,\nhtml.ao3cr-theme-night .ao3reader-row input,\nhtml.ao3cr-theme-night .ao3reader-row select,\nhtml.ao3cr-theme-night .ao3reader-full-input,\nhtml.ao3cr-theme-night .ao3reader-cond-body input,\nhtml.ao3cr-theme-night .ao3reader-cond-body select,\nhtml.ao3cr-theme-night .ao3reader-card > textarea {\n  background: rgba(255, 255, 255, 0.07) !important;\n  color: var(--ao3reader-text) !important;\n  border-color: var(--ao3reader-line) !important;\n}\nhtml.ao3cr-theme-night .ao3reader-tab.is-active,\nhtml.ao3cr-theme-night .ao3reader-btn.primary,\nhtml.ao3cr-theme-night .ao3reader-btn.is-active,\nhtml.ao3cr-theme-night .ao3reader-seg-btn.is-active,\nhtml.ao3cr-theme-night .ao3reader-sort-btn.is-active,\nhtml.ao3cr-theme-night .ao3reader-icon-btn.is-active,\nhtml.ao3cr-theme-night .ao3reader-chip:hover,\nhtml.ao3cr-theme-night .ao3cr-reveal-one:hover {\n  background: var(--ao3reader-active) !important;\n  border-color: var(--ao3reader-active) !important;\n  color: #1f1c1b !important;\n}\nhtml.ao3cr-theme-night .ao3reader-pill,\nhtml.ao3cr-theme-night .ao3reader-seg,\nhtml.ao3cr-theme-night .ao3reader-count { background: rgba(255, 255, 255, 0.08); }\nhtml.ao3cr-theme-night .ao3reader-qbadge { background: var(--ao3reader-active); color: #1f1c1b; }\nhtml.ao3cr-theme-night .ao3reader-slider input[type=\"range\"],\nhtml.ao3cr-theme-night .ao3reader-toggles input { accent-color: #d8cfc6; }\n";

  /* ---- common ---- */
/* ao3reader - 共享核心：规范化、屏蔽匹配、搜索 URL 构造、存储 */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'ao3cr_state';
  const META_CACHE_KEY = 'ao3cr_meta_cache';
  const META_TTL = 30 * 24 * 60 * 60 * 1000;
  const META_MAX = 500;
  const ALLOW_TTL = 30 * 24 * 60 * 60 * 1000;
  const ALLOW_MAX = 500;
  const MAIN_ORIGIN = 'https://archiveofourown.org';

  /** 用户当前所在的 AO3 站点 origin（兼容主站、子域与 archiveofourown.gay） */
  function siteOrigin() {
    try {
      const h = location.hostname || '';
      if (h === 'archiveofourown.org' || h.endsWith('.archiveofourown.org') || h === 'archiveofourown.gay') {
        return location.origin;
      }
    } catch (e) {}
    return MAIN_ORIGIN;
  }

  const DEFAULT_READING = {
    enabled: true,
    fontSize: 16,
    lineHeight: 1.8,
    paragraphGap: 1.0,
    letterSpacing: 0,
    indent: 0,
    maxWidth: 760,
    fontFamily: 'default',
    align: 'default',
    theme: 'default'
  };

  const DEFAULT_SETTINGS = {
    enabled: true,
    hideRead: false,
    hideBookmarked: false,
    autoMarkRead: true,
    revealBlocked: false,
    blockAnonymous: false,
    ao3Username: '',
    showDockBadge: true,
    dockPos: null,
    reading: Object.assign({}, DEFAULT_READING)
  };

  const DEFAULT_QUEUE = { later: {}, reading: {}, done: {} };

  const DEFAULT_STATE = {
    version: 3,
    rules: [],
    readWorks: {},
    bookmarkedWorks: {},
    allowWorks: {},
    titleCache: {},
    metaFail: {},
    queue: { later: {}, reading: {}, done: {} },
    settings: Object.assign({}, DEFAULT_SETTINGS)
  };

  const SORT_OPTIONS = [
    { key: 'kudos', label: 'Kudos', column: 'kudos_count', query: 'kudos' },
    { key: 'hits', label: 'Hits', column: 'hits', query: 'hits' },
    { key: 'comments', label: '评论', column: 'comments_count', query: 'comments' },
    { key: 'bookmarks', label: '书签', column: 'bookmarks_count', query: 'bookmarks' },
    { key: 'words', label: '字数', column: 'word_count', query: 'words' },
    { key: 'posted', label: '发布日期', column: '', query: 'posted' },
    { key: 'updated', label: '更新日期', column: 'revised_at', query: 'updated' },
    { key: 'best', label: '最佳匹配', column: '', query: '' }
  ];

  const RATING_OPTIONS = [
    { id: '9', label: 'Not Rated' },
    { id: '10', label: 'General Audiences' },
    { id: '11', label: 'Teen And Up Audiences' },
    { id: '12', label: 'Mature' },
    { id: '13', label: 'Explicit' }
  ];

  const LANGUAGE_OPTIONS = [
    { id: 'zh', label: '中文（普通话）' },
    { id: 'yue', label: '中文（粤语）' },
    { id: 'en', label: 'English' },
    { id: 'ja', label: '日本語' },
    { id: 'ko', label: '한국어' },
    { id: 'fr', label: 'Français' },
    { id: 'de', label: 'Deutsch' },
    { id: 'es', label: 'Español' }
  ];

  function uid() {
    return 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Unicode 规范化：全角转半角、统一大小写与空白，保证中文/英文关键词稳定匹配 */
  function normalizeText(value) {
    return String(value == null ? '' : value)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** 仅保留字母和数字，用于中文 CP 连写变体比对 */
  function compactKey(value) {
    return normalizeText(value).replace(/[^\p{L}\p{N}]+/gu, '');
  }

  /**
   * CP / 关系标签规范化键：
   * 将 A/B、A×B、A & B、B/A 等拆成角色集合后排序拼接；
   * 中文连写（如「甲乙」）保留整体紧凑形式作为第二比对键。
   */
  function cpKeys(value) {
    const raw = normalizeText(value);
    const parts = raw
      .split(/[／/&＆×✕╳·•—–\-_+＋,，、。.:：\s]+/)
      .map(compactKey)
      .filter(Boolean);
    const ordered = parts.length >= 2 ? parts.sort().join('/') : '';
    return { ordered: ordered, compact: compactKey(raw) };
  }

  function parseWorkId(value) {
    if (value == null) return '';
    const s = String(value);
    const m = s.match(/\/works\/(\d+)/) || s.match(/^\s*(\d+)\s*$/);
    return m ? m[1] : '';
  }

  function parseNumber(value) {
    const digits = String(value == null ? '' : value).replace(/[^\d]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  function parseDateToTime(value) {
    const s = String(value == null ? '' : value).trim();
    if (!s) return 0;
    const iso = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (iso) return Date.UTC(+iso[1], +iso[2] - 1, +iso[3]);
    const months = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
    const dmy = s.match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/);
    if (dmy) return Date.UTC(+dmy[3], months[dmy[2].toLowerCase()], +dmy[1]);
    return 0;
  }

  function stringMatches(rule, candidate, isRelationship) {
    const pattern = String(rule.value == null ? '' : rule.value).trim();
    if (!pattern) return false;
    const text = String(candidate == null ? '' : candidate);
    const mode = rule.match || 'contains';

    if (mode === 'regex') {
      try { return new RegExp(pattern, 'iu').test(text); } catch (e) { return false; }
    }

    if (mode === 'exact') {
      if (rule.type === 'tag' && isRelationship && rule.cpCompact !== false) {
        const rp = cpKeys(pattern);
        const rt = cpKeys(text);
        if (rp.ordered && rp.ordered === rt.ordered) return true;
        if (rp.compact && rp.compact === rt.compact) return true;
        return false;
      }
      return normalizeText(pattern) === normalizeText(text);
    }

    // contains
    return normalizeText(text).includes(normalizeText(pattern));
  }

  function getSearchFields(work, scope) {
    switch (scope) {
      case 'title': return [work.title];
      case 'author': return work.authors || [];
      case 'summary': return [work.summary];
      case 'relationship': return (work.tags || []).filter(t => t.type === 'relationships').map(t => t.name);
      case 'tag': return (work.tags || []).map(t => t.name);
      case 'all':
      default:
        return [work.title, work.summary]
          .concat(work.authors || [])
          .concat((work.tags || []).map(t => t.name))
          .concat(work.series || []);
    }
  }

  /** 返回命中的第一条屏蔽规则，或 null */
  const SCOPE_TO_TAGTYPE = {
    relationship: 'relationships',
    character: 'characters',
    fandom: 'fandoms',
    freeform: 'freeforms',
    warning: 'warnings',
    rating: 'ratings',
    category: 'categories'
  };

  function findBlockingRule(work, rules, settings, allowWorks) {
    if (!settings || !settings.enabled) return null;
    if (allowWorks && allowWorks[String(work.id)]) return null;
    const list = Array.isArray(rules) ? rules : [];

    if (settings.blockAnonymous && work.isAnonymous) {
      return { id: '__anonymous__', type: 'author', value: 'Anonymous', note: '匿名作者' };
    }

    for (const rule of list) {
      if (!rule || rule.enabled === false) continue;

      if (rule.type === 'work') {
        const target = parseWorkId(rule.value);
        if (target && String(work.id) === target) return rule;
        continue;
      }

      if (rule.type === 'author') {
        const val = normalizeText(rule.value);
        const isAnonAlias = /^(anonymous|匿名|匿名作者|anon)$/i.test(val);
        if (work.isAnonymous && isAnonAlias) return rule;
        for (const author of (work.authors || [])) {
          if (stringMatches(rule, author, false)) return rule;
        }
        continue;
      }

      // Fandom 规则：兼容 type:'fandom'（旧规则与快捷屏蔽）与 scope:'fandom' 的 tag 规则
      if (rule.type === 'fandom' || (rule.type === 'tag' && rule.scope === 'fandom')) {
        const fandomTags = (work.tags || []).filter(t => t.type === 'fandoms');
        for (const tag of fandomTags) {
          if (stringMatches(rule, tag.name, false)) return rule;
        }
        continue;
      }

      if (rule.type === 'tag') {
        const scope = rule.scope || 'all';
        const targetType = SCOPE_TO_TAGTYPE[scope] || scope;
        const tags = (work.tags || []).filter(t => {
          if (scope === 'all') return true;
          return t.type === targetType;
        });
        for (const tag of tags) {
          const isRel = tag.type === 'relationships';
          if (stringMatches(rule, tag.name, isRel || targetType === 'relationships')) return rule;
        }
        continue;
      }

      if (rule.type === 'keyword') {
        const fields = getSearchFields(work, rule.scope || 'all');
        for (const field of fields) {
          if (stringMatches(rule, field, false)) return rule;
        }
      }
    }
    return null;
  }

  function quoteTerm(term) {
    const s = String(term || '').trim();
    if (!s) return '';
    return /["()\s]/.test(s) || /[\u4e00-\u9fff]/.test(s) ? '"' + s.replace(/"/g, '') + '"' : s;
  }

  /**
   * 构造 AO3 原生搜索/筛选 URL。
   * 所有排序与筛选均由 AO3 服务器执行，因此覆盖全站全部结果，而非仅当前页。
   */
  function buildSearchUrl(cfg) {
    const c = cfg || {};
    const f = c.filters || {};
    const params = new URLSearchParams();

    let base;
    if (c.mode === 'tag') {
      const tag = String(c.tag || '').trim();
      if (!tag) return '';
      // AO3 的 tag_id 只接受数字 ID；按名称跳转应使用 /tags/<encoded>/works，
      // 与 /works 共用 WorksController#index，排序与筛选表单参数同样生效
      base = siteOrigin() + '/tags/' + encodeURIComponent(tag) + '/works';
    } else {
      base = siteOrigin() + '/works/search';
    }

    const queryParts = [];
    const sortDef = SORT_OPTIONS.find(s => s.key === (c.sort || 'kudos')) || SORT_OPTIONS[0];
    const asc = c.direction === 'asc';

    // 发布日期排序使用 AO3 官方隐藏操作符 sort:posted / sort:>posted
    if (sortDef.key === 'posted') {
      queryParts.push(asc ? 'sort:>posted' : 'sort:posted');
    } else if (sortDef.key === 'updated') {
      queryParts.push(asc ? 'sort:>updated' : 'sort:updated');
    } else if (sortDef.column) {
      params.set('work_search[sort_column]', sortDef.column);
      params.set('work_search[sort_direction]', asc ? 'asc' : 'desc');
    }

    if (c.mode === 'search') {
      const cpInput = String(c.cp || '').trim();
      if (cpInput) {
        if (c.cpField === 'relationship_names') {
          params.set('work_search[relationship_names]', cpInput.split(/[,，\n]+/).map(s => s.trim()).filter(Boolean).join(','));
        } else {
          const terms = cpInput.split(/[,，\n]+/).map(s => s.trim()).filter(Boolean).map(quoteTerm);
          const joiner = c.cpJoin === 'OR' ? ' OR ' : ' AND ';
          queryParts.push(terms.join(joiner));
        }
      }
    }

    // 数值筛选：min / max → >min / <max / min-max
    const numericFields = [
      ['word_count', f.wordMin, f.wordMax],
      ['kudos_count', f.kudosMin, null],
      ['hits', f.hitsMin, null],
      ['comments_count', f.commentsMin, null],
      ['bookmarks_count', f.bookmarksMin, null]
    ];
    for (const [key, min, max] of numericFields) {
      const lo = String(min == null ? '' : min).trim();
      const hi = String(max == null ? '' : max).trim();
      if (lo && hi) params.set('work_search[' + key + ']', lo + '-' + hi);
      else if (lo) params.set('work_search[' + key + ']', '>' + lo);
      else if (hi) params.set('work_search[' + key + ']', '<' + hi);
    }

    // 更新日期区间（AO3 表单 Date Updated 支持 >YYYY-MM-DD / <YYYY-MM-DD / A,B）
    const from = String(f.dateFrom || '').trim();
    const to = String(f.dateTo || '').trim();
    if (from && to) params.set('work_search[revised_at]', from + ',' + to);
    else if (from) params.set('work_search[revised_at]', '>' + from);
    else if (to) params.set('work_search[revised_at]', '<' + to);

    if (f.complete === 'T' || f.complete === 'F') params.set('work_search[complete]', f.complete);
    if (f.singleChapter === 'T') params.set('work_search[single_chapter]', 'T');
    if (f.language) params.set('work_search[language_id]', f.language);
    if (f.rating) params.set('work_search[rating_ids]', f.rating);

    if (String(f.includeText || '').trim()) queryParts.push(quoteTerm(f.includeText));
    const excludes = String(f.excludeTags || '').split(/[,，\n]+/).map(s => s.trim()).filter(Boolean);
    for (const ex of excludes) queryParts.push('-' + quoteTerm(ex));
    if (f.excludeAnonymous) queryParts.push('-creators: Anonymous');
    if (f.excludeOrphan) queryParts.push('-creators: orphan_account');
    if (f.otp) queryParts.push('otp: true');

    if (queryParts.length) params.set('work_search[query]', queryParts.join(' '));

    const qs = params.toString();
    const sep = base.indexOf('?') === -1 ? '?' : '&';
    return qs ? base + sep + qs : base;
  }

  function pruneAllow(map) {
    const now = Date.now();
    const out = {};
    const keys = Object.keys(map && typeof map === 'object' && !Array.isArray(map) ? map : {})
      .filter(id => {
        const at = map[id];
        return typeof at !== 'number' || now - at < ALLOW_TTL;
      })
      .sort((a, b) => (Number(map[b]) || 0) - (Number(map[a]) || 0))
      .slice(0, ALLOW_MAX);
    keys.forEach(id => { out[id] = map[id]; });
    return out;
  }

  function normalizeState(raw) {
    const s = raw && typeof raw === 'object' ? raw : {};
    const settings = Object.assign({}, DEFAULT_SETTINGS, s.settings && typeof s.settings === 'object' ? s.settings : {});
    // 兼容旧版本：将 settings.reading 迁移到顶层 reading
    const legacyReading = settings.reading && typeof settings.reading === 'object' ? settings.reading : {};
    delete settings.reading;
    const q = s.queue && typeof s.queue === 'object' ? s.queue : {};
    const laneMap = v => (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
    const queue = {
      later: laneMap(q.later),
      reading: laneMap(q.reading),
      done: laneMap(q.done)
    };
    const pos = settings.dockPos;
    if (pos && typeof pos === 'object' && Number.isFinite(pos.y)) {
      const winH = typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 844;
      settings.dockPos = {
        x: Number.isFinite(pos.x) ? pos.x : null,
        y: pos.y,
        yRatio: Number.isFinite(pos.yRatio) ? Math.min(1, Math.max(0, pos.yRatio)) : Math.min(1, Math.max(0, pos.y / Math.max(1, winH))),
        side: pos.side === 'left' || pos.side === 'right' ? pos.side : (Number.isFinite(pos.x) ? (pos.x < 620 ? 'left' : 'right') : 'right')
      };
    } else {
      settings.dockPos = null;
    }
    return {
      version: 3,
      rules: (Array.isArray(s.rules) ? s.rules : []).map(r => Object.assign({}, r, {
        action: r && r.action === 'collapse' ? 'collapse' : 'hide'
      })),
      readWorks: laneMap(s.readWorks),
      bookmarkedWorks: laneMap(s.bookmarkedWorks),
      allowWorks: pruneAllow(s.allowWorks),
      titleCache: laneMap(s.titleCache),
      metaFail: laneMap(s.metaFail),
      queue: queue,
      settings: settings,
      reading: Object.assign({}, DEFAULT_READING, legacyReading, s.reading && typeof s.reading === 'object' ? s.reading : {})
    };
  }
  function getReading(state) {
    return Object.assign({}, DEFAULT_READING, normalizeState(state).reading || {});
  }

  function loadState() {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      return Promise.resolve(normalizeState(null));
    }
    return new Promise(resolve => {
      try {
        chrome.storage.local.get(STORAGE_KEY, data => {
          resolve(normalizeState(data && data[STORAGE_KEY]));
        });
      } catch (e) {
        resolve(normalizeState(null));
      }
    });
  }

  function saveState(state) {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      return Promise.resolve();
    }
    return new Promise(resolve => {
      try {
        chrome.storage.local.set({ [STORAGE_KEY]: normalizeState(state) }, resolve);
      } catch (e) { resolve(); }
    });
  }

  function pruneMeta(meta) {
    const now = Date.now();
    const out = { titleCache: {}, metaFail: {} };
    const titles = Object.keys((meta && meta.titleCache) || {}).map(id => ({ id: id, v: meta.titleCache[id] }))
      .filter(x => x.v && (!x.v.at || now - x.v.at < META_TTL))
      .sort((a, b) => (b.v.at || 0) - (a.v.at || 0))
      .slice(0, META_MAX);
    titles.forEach(x => { out.titleCache[x.id] = x.v; });
    Object.keys((meta && meta.metaFail) || {}).forEach(id => {
      const at = meta.metaFail[id];
      if (typeof at === 'number' && now - at < META_TTL) out.metaFail[id] = at;
    });
    return out;
  }

  function normalizeMeta(raw) {
    const m = raw && typeof raw === 'object' ? raw : {};
    return pruneMeta({
      titleCache: m.titleCache && typeof m.titleCache === 'object' ? m.titleCache : {},
      metaFail: m.metaFail && typeof m.metaFail === 'object' ? m.metaFail : {}
    });
  }

  function loadMetaCache() {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      return Promise.resolve(normalizeMeta(null));
    }
    return new Promise(resolve => {
      try {
        chrome.storage.local.get(META_CACHE_KEY, data => {
          resolve(normalizeMeta(data && data[META_CACHE_KEY]));
        });
      } catch (e) {
        resolve(normalizeMeta(null));
      }
    });
  }

  function saveMetaCache(meta) {
    const clean = normalizeMeta(meta);
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
      return Promise.resolve(clean);
    }
    return new Promise(resolve => {
      try {
        chrome.storage.local.set({ [META_CACHE_KEY]: clean }, () => resolve(clean));
      } catch (e) { resolve(clean); }
    });
  }

  const api = {
    STORAGE_KEY: STORAGE_KEY,
    META_CACHE_KEY: META_CACHE_KEY,
    META_TTL: META_TTL,
    META_MAX: META_MAX,
    ALLOW_TTL: ALLOW_TTL,
    ALLOW_MAX: ALLOW_MAX,
    siteOrigin: siteOrigin,
    pruneAllow: pruneAllow,
    pruneMeta: pruneMeta,
    normalizeMeta: normalizeMeta,
    loadMetaCache: loadMetaCache,
    saveMetaCache: saveMetaCache,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    DEFAULT_READING: DEFAULT_READING,
    DEFAULT_STATE: DEFAULT_STATE,
    DEFAULT_QUEUE: DEFAULT_QUEUE,
    getReading: getReading,
    SORT_OPTIONS: SORT_OPTIONS,
    RATING_OPTIONS: RATING_OPTIONS,
    LANGUAGE_OPTIONS: LANGUAGE_OPTIONS,
    uid: uid,
    escapeHtml: escapeHtml,
    normalizeText: normalizeText,
    compactKey: compactKey,
    cpKeys: cpKeys,
    parseWorkId: parseWorkId,
    parseNumber: parseNumber,
    parseDateToTime: parseDateToTime,
    stringMatches: stringMatches,
    findBlockingRule: findBlockingRule,
    quoteTerm: quoteTerm,
    buildSearchUrl: buildSearchUrl,
    normalizeState: normalizeState,
    loadState: loadState,
    saveState: saveState
  };

  root.AO3CR = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);


  /* ---- blurb ---- */
/* ao3reader - 作品条目解析 */
(function (root) {
  'use strict';

  const C = root.AO3CR;
  const TAG_KINDS = ['warnings', 'relationships', 'characters', 'fandoms', 'freeforms', 'categories'];

  function text(el) {
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function parseBlurb(el) {
    const heading = el.querySelector('h4.heading');
    if (!heading) return null;
    const links = Array.from(heading.querySelectorAll('a'));
    const titleLink = links.find(a => a.getAttribute('rel') !== 'author' && C.parseWorkId(a.getAttribute('href') || ''));
    if (!titleLink) return null;
    const id = C.parseWorkId(titleLink.getAttribute('href'));
    if (!id) return null;

    const authorLinks = links.filter(a => a.getAttribute('rel') === 'author');
    const authors = authorLinks.map(text).filter(Boolean);
    const isAnonymous = authors.length === 0 || authors.every(a => /^(anonymous|匿名)$/i.test(a));

    const tags = [];
    const seen = new Set();
    const addTag = (name, type) => {
      if (!name) return;
      const key = type + '::' + C.normalizeText(name);
      if (seen.has(key)) return;
      seen.add(key);
      tags.push({ name: name, type: type });
    };

    el.querySelectorAll('ul.tags.commas li, ul.tags li').forEach(li => {
      const cls = li.className || '';
      const type = TAG_KINDS.find(k => cls.indexOf(k) !== -1) || 'freeforms';
      li.querySelectorAll('a.tag').forEach(a => addTag(text(a), type));
    });

    // 分级 / 警告 / 分类 / 完结状态等必需标签，按真实类别标注
    const REQUIRED_TYPE = {
      rating: 'ratings', ratings: 'ratings',
      warnings: 'warnings', warning: 'warnings',
      category: 'categories', categories: 'categories',
      complete: 'complete', status: 'complete'
    };
    el.querySelectorAll('ul.required-tags li').forEach(li => {
      const span = li.querySelector('span.text');
      const label = text(span) || li.getAttribute('title') || '';
      const cls = li.className || '';
      const type = Object.keys(REQUIRED_TYPE).find(k => cls.indexOf(k) !== -1);
      if (label) addTag(label, type ? REQUIRED_TYPE[type] : 'ratings');
    });

    const stats = {};
    ['words', 'chapters', 'kudos', 'hits', 'comments', 'bookmarks', 'language'].forEach(key => {
      const dd = el.querySelector('dl.stats dd.' + key) || el.querySelector('dd.' + key);
      stats[key] = text(dd);
    });
    stats.wordsNum = C.parseNumber(stats.words);
    stats.kudosNum = C.parseNumber(stats.kudos);
    stats.hitsNum = C.parseNumber(stats.hits);
    stats.commentsNum = C.parseNumber(stats.comments);
    stats.bookmarksNum = C.parseNumber(stats.bookmarks);

    const summaryEl = el.querySelector('blockquote.userstuff.summary');
    const series = Array.from(el.querySelectorAll('ul.series li a')).map(text).filter(Boolean);

    // 更新日期优先 dd.status（AO3 的 "Updated: YYYY-MM-DD"），仅当它不含日期时才回退 p.datetime（首章发布日期）
    const statusText = text(el.querySelector('dd.status'));
    const datetimeText = text(el.querySelector('p.datetime'));
    const statusTime = C.parseDateToTime(statusText);
    const updatedText = statusTime ? statusText : (datetimeText || statusText);
    const updatedTime = statusTime || C.parseDateToTime(datetimeText);

    const work = {
      id: id,
      title: text(titleLink),
      titleHref: titleLink.getAttribute('href'),
      authors: authors.length ? authors : (isAnonymous ? ['Anonymous'] : []),
      isAnonymous: isAnonymous,
      tags: tags,
      relationships: tags.filter(t => t.type === 'relationships').map(t => t.name),
      summary: summaryEl ? summaryEl.textContent.replace(/\s+/g, ' ').trim() : '',
      series: series,
      stats: stats,
      published: text(el.querySelector('dd.published')),
      updated: updatedText,
      publishedTime: C.parseDateToTime(text(el.querySelector('dd.published'))),
      updatedTime: updatedTime
    };
    work.publishedTime = work.publishedTime || work.updatedTime;
    return work;
  }

  root.AO3CRBlurb = {
    parseBlurb: parseBlurb
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AO3CRBlurb;
})(typeof window !== 'undefined' ? window : globalThis);


  /* ---- reading ---- */
/* ao3reader - 正文字体大小与阅读排版 */
(function (root) {
  'use strict';

  const C = root.AO3CR;
  const FONTS = {
    default: 'inherit',
    serif: '"Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", Georgia, serif',
    sans: '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Helvetica Neue", sans-serif',
    kai: '"Kaiti SC", "STKaiti", "KaiTi", "BiauKai", serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
  };
  const THEMES = {
    default: { bg: '', color: '' },
    paper: { bg: '#f6eedc', color: '#3b322b', head: '#efe5d0', link: '#8b2e2e', line: 'rgba(59, 50, 43, 0.18)', input: '#fffaf0' },
    night: { bg: '#1f1c1b', color: '#e6ded5', head: '#262220', link: '#d9b3a3', line: 'rgba(230, 222, 213, 0.16)', input: '#2b2725' }
  };

  function apply(cfg) {
    const r = Object.assign({}, C.DEFAULT_READING, cfg || {});
    const html = document.documentElement;
    let style = document.getElementById('ao3cr-reading-style');
    if (!style) {
      style = document.createElement('style');
      style.id = 'ao3cr-reading-style';
      (document.head || html).appendChild(style);
    }

    html.classList.remove('ao3cr-theme-paper', 'ao3cr-theme-night');
    if (!r.enabled) {
      html.classList.remove('ao3cr-reading');
      style.textContent = '';
      return;
    }

    const font = FONTS[r.fontFamily] || FONTS.default;
    const theme = THEMES[r.theme] || THEMES.default;
    const align = r.align === 'justify' ? 'justify' : r.align === 'left' ? 'left' : '';
    const body = '#chapters .userstuff, #workskin .userstuff, .chapter .userstuff';
    const paras = '#chapters .userstuff p, #workskin .userstuff p, .chapter .userstuff p';

    const lines = [
      '.ao3cr-reading #chapters, .ao3cr-reading #workskin {',
      '  max-width: ' + Number(r.maxWidth || 760) + 'px !important;',
      '  margin-left: auto !important;',
      '  margin-right: auto !important;',
      '}',
      '.ao3cr-reading ' + body + ' {',
      '  font-size: ' + Number(r.fontSize || 16) + 'px !important;',
      '  line-height: ' + Number(r.lineHeight || 1.8) + ' !important;',
      '  letter-spacing: ' + Number(r.letterSpacing || 0) + 'em !important;',
      (font !== 'inherit' ? '  font-family: ' + font + ' !important;' : ''),
      (theme.color ? '  color: ' + theme.color + ' !important;' : ''),
      '}',
      '.ao3cr-reading ' + paras + ' {',
      '  margin-top: 0 !important;',
      '  margin-bottom: ' + Number(r.paragraphGap || 0) + 'em !important;',
      '  text-indent: ' + Number(r.indent || 0) + 'em !important;',
      (align ? '  text-align: ' + align + ' !important;' : ''),
      '}'
    ];

    if (theme.bg) {
      const sel = 'html.ao3cr-reading.ao3cr-theme-' + r.theme;
      const page = sel + ' #wrapper';
      const tops = ['body', '#wrapper', '#inner', '#main', '#header', '#footer'];
      const inside = [
        '#chapters', '#workskin', '.chapter', '.chapter.preface',
        '.chapter .userstuff', '#chapter-nav', '.chapter.notes',
        '.notes', '.series', '.work.meta.group', '.pagination'
      ];
      lines.push(
        [sel].concat(tops.map(s => sel + ' ' + s), inside.map(s => page + ' ' + s)).join(', ') + ' {',
        '  background: ' + theme.bg + ' !important;',
        '  color: ' + theme.color + ' !important;',
        '}',
        sel + ' #header { background: ' + theme.head + ' !important; border-bottom: 1px solid ' + theme.line + ' !important; }',
        page + ' a, ' + page + ' a:visited, ' + sel + ' #header a, ' + sel + ' #header a:visited { color: ' + theme.link + ' !important; }',
        page + ' hr, ' + page + ' .navigation, ' + page + ' .tabs, ' + page + ' li.blurb, ' + page + ' .comment { border-color: ' + theme.line + ' !important; }',
        page + ' input:not([data-il]):not(.ao3reader-inline-bar input), ' +
        page + ' select:not([data-il]), ' +
        page + ' textarea, ' +
        page + ' button:not([data-il]):not([class*="ao3reader"]):not([class*="ao3cr-"]) {',
        '  background: ' + theme.input + ' !important;',
        '  color: ' + theme.color + ' !important;',
        '  border-color: ' + theme.line + ' !important;',
        '}',
        page + ' .navigation li a, ' + page + ' .navigation li.current { background: ' + theme.head + ' !important; color: ' + theme.color + ' !important; }'
      );
      html.classList.add('ao3cr-theme-' + r.theme);
    }

    style.textContent = lines.filter(Boolean).join('\n');
    html.classList.add('ao3cr-reading');
  }

  root.AO3CRReading = { apply: apply, FONTS: FONTS, THEMES: THEMES };
})(typeof window !== 'undefined' ? window : globalThis);


  /* ---- local-export ---- */
/* ao3reader - 本地生成 EPUB/HTML 与移动端文件保存 */
(function (root) {
  'use strict';

  const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent || '') && !root.MSStream;
  }

  function escapeHTML(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fixXHTML(html) {
    return String(html || '')
      .replace(/<br\s*\/?>/gi, '<br/>')
      .replace(/<hr\s*\/?>/gi, '<hr/>')
      .replace(/<img([^>]+)>/gi, (m, p) => p.trim().endsWith('/') ? m : '<img ' + p + ' />')
      .replace(/&(?!(?:[a-zA-Z]+|#[0-9]+|#x[0-9a-fA-F]+);)/g, '&amp;');
  }

  function cleanHTML(node) {
    if (!node) return '';
    const clone = node.cloneNode(true);
    clone.querySelectorAll('script, style, noscript').forEach(el => el.remove());
    return clone.innerHTML;
  }

  /* 从当前作品页提取元数据与章节，不依赖 AO3 下载端点 */
  function extractWork() {
    const titleEl = document.querySelector('h2.title.heading, .preface.group h2.title, h2.title');
    const title = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : 'ao3-work';
    const authorEls = document.querySelectorAll('.preface.group h3.byline a[rel="author"], h3.byline a[rel="author"]');
    const author = authorEls.length
      ? Array.from(authorEls).map(a => a.textContent.trim()).join(', ')
      : '';
    const summaryEl = document.querySelector('.preface.group .summary blockquote.userstuff');
    const notesEl = document.querySelector('.preface.group .notes blockquote.userstuff');
    const chapters = [];
    const nodes = Array.from(document.querySelectorAll('#chapters > .chapter'))
      .filter(n => n.tagName !== 'OL' && !n.classList.contains('index') && n.querySelector('.userstuff'));
    if (nodes.length) {
      nodes.forEach(node => {
        const t = node.querySelector('.chapter.preface.group h3.title, h3.title');
        const body = node.querySelector('.userstuff.module[role="article"], .userstuff');
        chapters.push({
          title: t ? t.textContent.replace(/\s+/g, ' ').trim() : 'Chapter ' + (chapters.length + 1),
          summary: cleanHTML(node.querySelector('.chapter.preface.group .summary blockquote.userstuff')),
          notes: cleanHTML(node.querySelector('.notes.module:not(.end) blockquote.userstuff')),
          content: cleanHTML(body),
          endNotes: cleanHTML(node.querySelector('.end.notes.module blockquote.userstuff'))
        });
      });
    } else {
      const body = document.querySelector('#chapters > .userstuff, .userstuff');
      chapters.push({ title: '', summary: '', notes: '', content: cleanHTML(body), endNotes: '' });
    }
    return {
      title: title || 'ao3-work',
      author: author || 'Unknown',
      summary: cleanHTML(summaryEl),
      notes: cleanHTML(notesEl),
      chapters: chapters,
      lang: (document.documentElement.lang || 'en').slice(0, 12)
    };
  }

  function safeName(s) {
    return String(s || 'ao3-work').replace(/[\\/:*?"<>|]/g, '_').slice(0, 100);
  }

  function chapterHTML(c) {
    return [
      c.title ? '<h2>' + escapeHTML(c.title) + '</h2>' : '',
      c.summary ? '<div class="summary"><h3>Summary</h3>' + c.summary + '</div>' : '',
      c.notes ? '<div class="notes">' + c.notes + '</div>' : '',
      c.content || '',
      c.endNotes ? '<div class="notes">' + c.endNotes + '</div>' : ''
    ].join('\n');
  }

  function generateLocalHtml(work) {
    const css = 'body{max-width:42em;margin:2em auto;padding:0 1em;line-height:1.8;font-family:Georgia,"Songti SC",serif}h1{font-size:1.6em}h2{font-size:1.25em;margin-top:2em}.byline{color:#666}.summary,.notes{color:#555;font-size:.92em}';
    const body = [
      '<h1>' + escapeHTML(work.title) + '</h1>',
      '<p class="byline">by ' + escapeHTML(work.author) + '</p>',
      work.summary ? '<div class="summary">' + work.summary + '</div>' : '',
      work.notes ? '<div class="notes">' + work.notes + '</div>' : '',
      work.chapters.map(chapterHTML).join('\n<hr/>\n')
    ].join('\n');
    return new Blob([
      '<!DOCTYPE html><html lang="' + escapeHTML(work.lang) + '"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      '<title>' + escapeHTML(work.title) + '</title><style>' + css + '</style></head><body>',
      body, '</body></html>'
    ], { type: 'text/html;charset=utf-8' });
  }

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      c ^= bytes[i];
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* 零依赖 ZIP（store 模式），首项 mimetype 不压缩，符合 EPUB 规范 */
  function makeZip(files) {
    const parts = [];
    const central = [];
    let offset = 0;
    files.forEach(([name, content]) => {
      const nameBytes = enc.encode(name);
      const data = typeof content === 'string' ? enc.encode(content) : content;
      const crc = crc32(data);
      // EPUB 规范要求 mimetype 首项不压缩且通常清除 UTF-8 标志位
      const flag = name === 'mimetype' ? 0 : 0x0800;
      const local = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, flag, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      parts.push(local, data);

      const cd = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, flag, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cd.set(nameBytes, 46);
      central.push(cd);
      offset += local.length + data.length;
    });
    const cdSize = central.reduce((s, c) => s + c.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    return new Blob([...parts, ...central, eocd], { type: 'application/epub+zip' });
  }

  function generateLocalEpub(work) {
    const css = 'body{line-height:1.8;font-family:Georgia,"Songti SC",serif}h1{font-size:1.6em}h2{font-size:1.25em;margin-top:2em}.byline{color:#666}';
    const files = [['mimetype', 'application/epub+zip']];
    files.push(['META-INF/container.xml',
      '<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>']);
    files.push(['OEBPS/Styles/style.css', css]);

    let manifest = '<item id="css" href="Styles/style.css" media-type="text/css"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>';
    let spine = '';
    let nav = '';
    let order = 1;
    const addPage = (id, title, body) => {
      const path = 'Text/' + id + '.xhtml';
      files.push(['OEBPS/' + path, [
        '<?xml version="1.0" encoding="utf-8"?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">',
        '<html xmlns="http://www.w3.org/1999/xhtml"><head><title>' + escapeHTML(title) + '</title>',
        '<link href="../Styles/style.css" rel="stylesheet" type="text/css"/></head><body>',
        fixXHTML(body), '</body></html>'].join('\n')]);
      manifest += '<item id="' + id + '" href="' + path + '" media-type="application/xhtml+xml"/>';
      spine += '<itemref idref="' + id + '"/>';
      nav += '<navPoint id="np-' + id + '" playOrder="' + (order++) + '"><navLabel><text>' +
        escapeHTML(title) + '</text></navLabel><content src="' + path + '"/></navPoint>';
    };
    addPage('titlepage', work.title, '<h1>' + escapeHTML(work.title) + '</h1><p class="byline">by ' + escapeHTML(work.author) + '</p>');
    work.chapters.forEach((c, i) => {
      addPage('chapter' + (i + 1), c.title || ('Chapter ' + (i + 1)), chapterHTML(c));
    });
    const bookId = 'ao3reader-' + Date.now();
    files.push(['OEBPS/content.opf', [
      '<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="2.0">',
      '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">',
      '<dc:title>' + escapeHTML(work.title) + '</dc:title><dc:creator>' + escapeHTML(work.author) + '</dc:creator>',
      '<dc:language>' + escapeHTML(work.lang) + '</dc:language><dc:identifier id="BookId">' + bookId + '</dc:identifier>',
      '</metadata><manifest>' + manifest + '</manifest><spine toc="ncx">' + spine + '</spine></package>'].join('\n')]);
    files.push(['OEBPS/toc.ncx', [
      '<?xml version="1.0" encoding="UTF-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">',
      '<head><meta name="dtb:uid" content="' + bookId + '"/></head><docTitle><text>' + escapeHTML(work.title) + '</text></docTitle>',
      '<navMap>' + nav + '</navMap></ncx>'].join('\n')]);
    return makeZip(files);
  }

  function generateLocal(work, format) {
    return format === 'epub' ? generateLocalEpub(work) : generateLocalHtml(work);
  }

  /* 把 URL 读成 Blob，移动端保存与内容校验都需要 */
  async function fetchBlob(url) {
    let sameOrigin = false;
    try { sameOrigin = new URL(url).origin === location.origin; } catch (e) {}
    if (!sameOrigin && typeof GM_xmlhttpRequest === 'function') {
      return new Promise((resolve, reject) => {
        GM_xmlhttpRequest({
          method: 'GET', url: url, responseType: 'blob', timeout: 30000,
          onload: r => {
            if (r.status >= 200 && r.status < 300) resolve(r.response || new Blob([r.responseText || '']));
            else reject(new Error('下载被拒绝（HTTP ' + r.status + '）'));
          },
          onerror: () => reject(new Error('下载请求失败')),
          ontimeout: () => reject(new Error('下载超时'))
        });
      });
    }
    const res = await fetch(url, { credentials: 'include' });
    if (!res.ok) throw new Error('下载被拒绝（HTTP ' + res.status + '）');
    const blob = await res.blob();
    if (/text\/html/i.test(blob.type || '')) {
      throw new Error('返回了登录或年龄确认页面，请先在当前浏览器登录 AO3');
    }
    return blob;
  }

  function blobLink(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  /* iOS 上 <a download> 常失效，优先系统分享保存到「文件」 */
  async function saveBlob(blob, filename) {
    if (isIOS() && navigator.canShare && navigator.share) {
      try {
        const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: filename });
          return { ok: true, via: 'share' };
        }
      } catch (e) {
        if (e && e.name === 'AbortError') throw new Error('已取消保存');
      }
    }
    if (typeof GM_download === 'function') {
      const url = URL.createObjectURL(blob);
      try {
        await new Promise((resolve, reject) => {
          GM_download({
            url: url, name: filename, saveAs: isIOS(),
            onload: resolve,
            onerror: () => reject(new Error('GM_download 失败')),
            ontimeout: () => reject(new Error('下载超时'))
          });
        });
        return { ok: true, via: 'gm' };
      } catch (e) {
        // 继续尝试链接保存
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      }
    }
    // 只使用同源 Blob URL 保存，不以 data: URL 或外部链接跳转页面
    blobLink(blob, filename);
    return { ok: true, via: 'blob' };
  }

  root.AO3CRLocalExport = {
    isIOS: isIOS,
    escapeHTML: escapeHTML,
    fixXHTML: fixXHTML,
    chapterHTML: chapterHTML,
    extractWork: extractWork,
    generateLocal: generateLocal,
    generateLocalHtml: generateLocalHtml,
    generateLocalEpub: generateLocalEpub,
    fetchBlob: fetchBlob,
    saveBlob: saveBlob,
    safeName: safeName,
    makeZip: makeZip
  };
})(typeof window !== 'undefined' ? window : globalThis);


  /* ---- full-export ---- */
/* ao3reader - 完整多章节抓取与全本 EPUB/HTML 生成 */
(function (root) {
  'use strict';

  const C = root.AO3CR;
  const L = root.AO3CRLocalExport;
  const CONCURRENCY = 2;
  const GAP_MS = 180;
  const MAX_RETRY = 3;

  function baseOrigin() { return C.siteOrigin(); }

  function parseHTML(html) {
    return new DOMParser().parseFromString(html || '', 'text/html');
  }

  function textOf(doc, sel) {
    const el = doc.querySelector(sel);
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function cleanHTML(node) {
    if (!node) return '';
    const clone = node.cloneNode(true);
    clone.querySelectorAll('script, style, noscript, form, iframe').forEach(el => el.remove());
    // 图片改为绝对路径，脱离站点后仍可显示
    clone.querySelectorAll('img[src]').forEach(img => {
      const src = img.getAttribute('src') || '';
      if (src && !/^(https?:|data:)/i.test(src)) {
        try { img.setAttribute('src', new URL(src, baseOrigin() + '/').href); } catch (e) {}
      }
    });
    return clone.innerHTML;
  }

  function htmlOf(doc, sel) {
    return cleanHTML(doc.querySelector(sel));
  }

  // 就地取材：不构造 view_adult / view_full_work 参数绕过鉴权
  function withParams(url) { return url; }

  function guardError(doc) {
    if (!doc || !doc.body) return 'empty';
    // 只检查登录/确认区块与主内容区，避免 AO3 顶栏常驻的 "Log in to the Archive" 误判
    if (doc.querySelector('#login, form#new_user_session, #adult-content-confirmation, .adult-content-confirmation')) {
      return doc.querySelector('#adult-content-confirmation, .adult-content-confirmation') ? 'adult' : 'login';
    }
    const main = doc.querySelector('#main') || doc.body;
    const txt = main.textContent || '';
    if (/only available to (?:logged-in users|registered users)|Log in to the Archive to (?:view|read|download)/i.test(txt)) return 'login';
    if (/This work could have adult content|adult content confirmation|Yes, I am over 18|Yes, Continue/i.test(txt)) return 'adult';
    if (/Sorry, you don't have permission|Access denied/i.test(txt)) return 'permission';
    return '';
  }

  function guardMessage(code) {
    if (code === 'login') return '请先打开该作品页并完成 AO3 登录，再点下载当前作品';
    if (code === 'adult') return '请先打开该作品页通过 AO3 年龄确认，再点下载当前作品';
    if (code === 'permission') return '该作品限制了访问';
    return '无法打开作品页';
  }

  function sleep(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal && signal.aborted) return reject(abortError());
      const t = setTimeout(() => {
        if (signal) signal.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      function onAbort() {
        clearTimeout(t);
        reject(abortError());
      }
      if (signal) signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  function abortError() {
    const e = new Error('已取消下载');
    e.name = 'AbortError';
    return e;
  }

  function gmGet(url) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const done = (ok, v) => { if (!settled) { settled = true; ok ? resolve(v) : reject(v); } };
      const timer = setTimeout(() => done(false, new Error('请求超时')), 26000);
      try {
        GM_xmlhttpRequest({
          method: 'GET', url: url, timeout: 25000,
          onload: r => { clearTimeout(timer); done(true, { status: r.status, text: r.responseText || '', retryAfter: r.headers && r.headers['retry-after'] }); },
          onerror: () => { clearTimeout(timer); done(false, new Error('网络请求失败')); },
          ontimeout: () => { clearTimeout(timer); done(false, new Error('请求超时')); }
        });
      } catch (e) {
        clearTimeout(timer);
        done(false, e);
      }
    });
  }

  async function fetchOnce(url, signal) {
    if (signal && signal.aborted) throw abortError();
    let same = false;
    try { same = new URL(url).origin === location.origin; } catch (e) {}
    if (same && typeof fetch === 'function') {
      try {
        const r = await fetch(url, { credentials: 'include', signal: signal });
        const status = r.status == null ? (r.ok === false ? 500 : 200) : r.status;
        return { status: status, text: await r.text(), retryAfter: r.headers && r.headers.get ? r.headers.get('retry-after') : null };
      } catch (e) {
        if (e && e.name === 'AbortError') throw abortError();
        if (typeof GM_xmlhttpRequest === 'function') return gmGet(url);
        throw e;
      }
    }
    if (typeof GM_xmlhttpRequest === 'function') return gmGet(url);
    const r = await fetch(url, { credentials: 'include', signal: signal });
    const status = r.status == null ? (r.ok === false ? 500 : 200) : r.status;
    return { status: status, text: await r.text(), retryAfter: r.headers && r.headers.get ? r.headers.get('retry-after') : null };
  }

  async function fetchText(url, signal) {
    let lastErr = null;
    for (let attempt = 0; attempt <= MAX_RETRY; attempt++) {
      if (signal && signal.aborted) throw abortError();
      try {
        const res = await fetchOnce(url, signal);
        if (res.status === 429 && attempt < MAX_RETRY) {
          const ra = parseInt(res.retryAfter, 10);
          const wait = Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 60000)
            : Math.min(1000 * Math.pow(2, attempt) + Math.random() * 400, 15000);
          await sleep(wait, signal);
          continue;
        }
        if (res.status >= 200 && res.status < 300) return res.text;
        // 429 用尽重试时给出明确提示
        if (res.status === 429) throw new Error('AO3 请求过频，请稍后再试');
        throw new Error('HTTP ' + res.status);
      } catch (e) {
        if (e && e.name === 'AbortError') throw abortError();
        lastErr = e;
        if (attempt < MAX_RETRY && /网络请求失败|请求超时|Failed to fetch/i.test(e.message || '')) {
          await sleep(600 * Math.pow(2, attempt), signal);
          continue;
        }
        throw e;
      }
    }
    throw lastErr || new Error('请求失败');
  }

  /* ---- 元数据与章节目录 ---- */
  function parseMeta(doc, id, origin) {
    const title = textOf(doc, 'h2.title.heading, .preface.group h2.title, h2.title') || 'ao3-work';
    const authors = Array.from(doc.querySelectorAll('.preface.group h3.byline a[rel="author"], h3.byline a[rel="author"]'))
      .map(a => a.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const tags = {};
    ['rating', 'warning', 'category', 'fandom', 'relationship', 'character', 'freeform'].forEach(g => {
      const vals = Array.from(doc.querySelectorAll('dd.' + g + '.tags a.tag')).map(a => a.textContent.trim());
      if (vals.length) tags[g] = vals;
    });
    const stats = {};
    ['published', 'updated', 'status', 'words', 'chapters', 'kudos', 'comments', 'bookmarks', 'hits'].forEach(k => {
      const v = textOf(doc, 'dd.' + k);
      if (v) stats[k] = v;
    });

    // 章节目录：AO3 多章作品在 ol.chapter.index.group 中列出全部章节链接
    const seen = {};
    const re = new RegExp('/works/' + id + '/chapters/(\\d+)');
    const collect = (selector, sortByNumber) => {
      const out = [];
      doc.querySelectorAll(selector).forEach(a => {
        const href = a.getAttribute('href') || '';
        const m = href.match(re);
        if (!m || seen[m[1]]) return;
        seen[m[1]] = true;
        let url = '';
        try { url = withParams(new URL(href, origin + '/').href, false); } catch (e) { return; }
        out.push({ chapterId: m[1], url: url, title: a.textContent.replace(/\s+/g, ' ').trim() });
      });
      if (sortByNumber) out.sort((a, b) => Number(a.chapterId) - Number(b.chapterId));
      return out;
    };
    let links = collect('.chapter.index.group li a[href*="/chapters/"]', false);
    if (!links.length) links = collect('a[href*="/works/' + id + '/chapters/"]', true);

    return {
      title: title,
      author: authors.join(', ') || 'Unknown',
      summary: htmlOf(doc, '.preface.group .summary blockquote.userstuff'),
      notes: htmlOf(doc, '.preface.group .notes blockquote.userstuff'),
      tags: tags,
      stats: stats,
      lang: (doc.documentElement.lang || 'en').slice(0, 12),
      url: origin + '/works/' + id,
      chapters: links
    };
  }

  function parseChapterNode(node, fallbackIndex) {
    if (!node) return null;
    const t = node.querySelector('.chapter.preface.group h3.title, h3.title');
    const body = node.querySelector('.userstuff.module[role="article"]') || node.querySelector('.userstuff');
    return {
      title: t ? t.textContent.replace(/\s+/g, ' ').trim() : ('Chapter ' + (fallbackIndex + 1)),
      summary: cleanHTML(node.querySelector('.chapter.preface.group .summary blockquote.userstuff')),
      notes: cleanHTML(node.querySelector('.chapter.preface.group .notes.module:not(.end) blockquote.userstuff')),
      content: cleanHTML(body),
      endNotes: cleanHTML(node.querySelector('.end.notes.module blockquote.userstuff'))
    };
  }

  function chaptersOnPage(doc) {
    // 排除章节索引 <ol class="chapter index group">，只取真正的章节正文节点
    const nodes = Array.from(doc.querySelectorAll('#chapters > .chapter'))
      .filter(n => n.tagName !== 'OL' && !n.classList.contains('index') && n.querySelector('.userstuff'));
    if (!nodes.length) return [];
    return nodes.map((node, i) => parseChapterNode(node, i)).filter(Boolean);
  }

  /* AO3 Translator 同款：直接从当前页面 DOM 就地取出全部章节，零网络请求 */
  function extractCurrentWork(id) {
    const host = document.querySelector('#chapters');
    if (!host) return null;
    const nodes = Array.from(host.children).filter(n =>
      n.classList.contains('chapter') && n.tagName !== 'OL' && !n.classList.contains('index')
    );
    if (!nodes.length) {
      const single = Array.from(host.children).find(n => n.classList.contains('userstuff'));
      if (single) nodes.push(single);
    }
    const chapters = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const t = node.classList.contains('userstuff')
        ? null
        : (node.querySelector('.chapter.preface.group h3.title, h3.title'));
      const body = node.classList.contains('userstuff')
        ? node
        : (node.querySelector('.userstuff.module[role="article"]') || node.querySelector('.userstuff'));
      const c = {
        title: t ? t.textContent.replace(/\s+/g, ' ').trim() : ('Chapter ' + (i + 1)),
        summary: cleanHTML(node.querySelector('.chapter.preface.group .summary blockquote.userstuff')),
        notes: cleanHTML(node.querySelector('.chapter.preface.group .notes.module:not(.end) blockquote.userstuff')),
        content: cleanHTML(body),
        endNotes: cleanHTML(node.querySelector('.end.notes.module blockquote.userstuff'))
      };
      if (c.content || c.summary) chapters.push(c);
    }
    if (!chapters.length) return null;
    const d = parseHTML(document.documentElement.outerHTML);
    const meta = parseMeta(d, id, baseOrigin());
    return { meta: meta, chapters: chapters };
  }

  function expectedChapters(meta) {
    const s = String((meta && meta.stats && meta.stats.chapters) || '');
    const both = s.match(/(\d+)\s*\/\s*(\d+)/);
    if (both) return Number(both[2]);
    const one = s.match(/^\s*(\d+)\s*$/);
    return one ? Number(one[1]) : 0;
  }

  function parseChapterDoc(doc, index, fallbackTitle) {
    const err = guardError(doc);
    if (err) throw new Error(guardMessage(err));
    const node = Array.from(doc.querySelectorAll('#chapters > .chapter, #chapters .chapter, .chapter'))
      .find(n => n.tagName !== 'OL' && !n.classList.contains('index') && n.querySelector('.userstuff'));
    const c = parseChapterNode(node, index);
    if (!c) throw new Error('第 ' + (index + 1) + ' 章解析失败');
    if (fallbackTitle && c.title === 'Chapter ' + (index + 1)) c.title = fallbackTitle;
    return c;
  }

  /* 并发 2 抓取全部章节，带 429 退避与进度回调 */
  async function fetchAllChapters(meta, initialDoc, onProgress, signal) {
    const progress = typeof onProgress === 'function' ? onProgress : () => {};
    const list = meta.chapters;
    const results = new Array(list.length);
    let cursor = 0;
    let done = 0;

    // 当前页如已含全部章节（?show_full=true），直接复用，省去全部请求
    const onPage = initialDoc ? chaptersOnPage(initialDoc) : [];
    if (list.length && onPage.length >= list.length) {
      progress({ current: onPage.length, total: onPage.length, title: '' });
      return onPage;
    }

    async function worker() {
      while (cursor < list.length) {
        if (signal && signal.aborted) throw abortError();
        const i = cursor++;
        const item = list[i];
        const html = await fetchText(item.url, signal);
        results[i] = parseChapterDoc(parseHTML(html), i, item.title);
        done++;
        progress({ current: done, total: list.length, title: results[i].title });
        if (cursor < list.length) await sleep(GAP_MS, signal);
      }
    }

    const workers = [];
    for (let i = 0; i < Math.min(CONCURRENCY, list.length); i++) workers.push(worker());
    await Promise.all(workers);
    return results;
  }

  /* 作品信息页（标题页 + 摘要 + 标签 + 统计） */
  function metaPage(work) {
    const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const lines = [];
    lines.push('<h1>' + esc(work.title) + '</h1>');
    lines.push('<p class="byline">by ' + esc(work.author) + '</p>');
    if (work.summary) lines.push('<div class="summary"><h3>Summary</h3>' + work.summary + '</div>');
    if (work.notes) lines.push('<div class="notes">' + work.notes + '</div>');
    Object.keys(work.tags || {}).forEach(g => {
      const label = { rating: 'Rating', warning: 'Warnings', category: 'Category', fandom: 'Fandom',
        relationship: 'Relationship', character: 'Characters', freeform: 'Tags' }[g] || g;
      lines.push('<p><b>' + label + ':</b> ' + esc(work.tags[g].join(', ')) + '</p>');
    });
    const statKeys = ['published', 'updated', 'status', 'words', 'chapters', 'kudos', 'comments', 'bookmarks', 'hits'];
    const statVals = statKeys.filter(k => work.stats && work.stats[k]).map(k => k + ': ' + work.stats[k]);
    if (statVals.length) lines.push('<p class="stats">' + esc(statVals.join(' | ')) + '</p>');
    lines.push('<p class="source">' + esc(work.url) + '</p>');
    return lines.join('\n');
  }

  function buildHtml(work) {
    const css = 'body{max-width:42em;margin:2em auto;padding:0 1em;line-height:1.8;font-family:Georgia,"Songti SC",serif}' +
      'h1{font-size:1.6em}h2{font-size:1.25em;margin-top:2em}.byline{color:#666}.summary,.notes,.stats,.source{color:#555;font-size:.92em}' +
      'img{max-width:100%;height:auto}';
    const body = [
      metaPage(work),
      '<hr/>',
      work.chapters.map(L.chapterHTML || (c => '<h2>' + c.title + '</h2>' + (c.content || ''))).join('\n<hr/>\n')
    ].join('\n');
    return new Blob([
      '<!DOCTYPE html><html lang="' + String(work.lang || 'en').replace(/"/g, '') + '"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      '<title>' + String(work.title).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</title><style>' + css + '</style></head><body>',
      body, '</body></html>'
    ], { type: 'text/html;charset=utf-8' });
  }

  function buildEpub(work) {
    const css = 'body{line-height:1.8;font-family:Georgia,"Songti SC",serif}h1{font-size:1.6em}h2{font-size:1.25em;margin-top:2em}' +
      '.byline{color:#666}.summary,.notes,.stats,.source{color:#555;font-size:.92em}img{max-width:100%;height:auto}';
    const files = [['mimetype', 'application/epub+zip']];
    files.push(['META-INF/container.xml',
      '<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">' +
      '<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>']);
    files.push(['OEBPS/Styles/style.css', css]);

    const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const fix = s => L.fixXHTML ? L.fixXHTML(s) : String(s || '');
    const chapterHTML = L.chapterHTML || (c => '<h2>' + esc(c.title) + '</h2>' + (c.content || ''));

    let manifest = '<item id="css" href="Styles/style.css" media-type="text/css"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>';
    let spine = '';
    let nav = '';
    let order = 1;
    const addPage = (id, title, body) => {
      const path = 'Text/' + id + '.xhtml';
      files.push(['OEBPS/' + path, [
        '<?xml version="1.0" encoding="utf-8"?><!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.1//EN" "http://www.w3.org/TR/xhtml11/DTD/xhtml11.dtd">',
        '<html xmlns="http://www.w3.org/1999/xhtml"><head><title>' + esc(title) + '</title>',
        '<link href="../Styles/style.css" rel="stylesheet" type="text/css"/></head><body>',
        fix(body), '</body></html>'].join('\n')]);
      manifest += '<item id="' + id + '" href="' + path + '" media-type="application/xhtml+xml"/>';
      spine += '<itemref idref="' + id + '"/>';
      nav += '<navPoint id="np-' + id + '" playOrder="' + (order++) + '"><navLabel><text>' +
        esc(title) + '</text></navLabel><content src="' + path + '"/></navPoint>';
    };
    addPage('titlepage', work.title, metaPage(work));
    work.chapters.forEach((c, i) => {
      const title = c.title || ('Chapter ' + (i + 1));
      addPage('chapter' + (i + 1), title, chapterHTML(c));
    });

    const bookId = 'ao3reader-' + Date.now();
    files.push(['OEBPS/content.opf', [
      '<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="2.0">',
      '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:opf="http://www.idpf.org/2007/opf">',
      '<dc:title>' + esc(work.title) + '</dc:title><dc:creator>' + esc(work.author) + '</dc:creator>',
      '<dc:language>' + esc(work.lang) + '</dc:language><dc:identifier id="BookId">' + bookId + '</dc:identifier>',
      '</metadata><manifest>' + manifest + '</manifest><spine toc="ncx">' + spine + '</spine></package>'].join('\n')]);
    files.push(['OEBPS/toc.ncx', [
      '<?xml version="1.0" encoding="UTF-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">',
      '<head><meta name="dtb:uid" content="' + bookId + '"/></head><docTitle><text>' + esc(work.title) + '</text></docTitle>',
      '<navMap>' + nav + '</navMap></ncx>'].join('\n')]);
    return L.makeZip(files);
  }

  /* 只做一次同源作品页请求，就地取回页面内容；不绕过登录与年龄确认 */
  async function fetchWorkHtml(url, signal) {
    const html = await fetchText(url, signal);
    const code = guardError(parseHTML(html));
    if (code) throw new Error(guardMessage(code));
    return html;
  }

  function assemble(meta, chapters, fmt, partial) {
    const work = Object.assign({}, meta, { chapters: chapters });
    const blob = fmt === 'epub' ? buildEpub(work) : buildHtml(work);
    const name = L.safeName(work.title) + ' - ' + L.safeName(work.author) + '.' + fmt;
    return { ok: true, format: fmt, blob: blob, name: name, work: work, chapters: chapters.length, partial: !!partial };
  }

  /* 主入口：优先就地读取当前页全本 DOM（AO3 Translator 同款），必要时才请求全本视图 */
  async function buildFull(workId, format, opts) {
    const id = C.parseWorkId(workId);
    if (!id) throw new Error('请输入有效的作品 ID 或链接');
    const fmt = format === 'html' ? 'html' : 'epub';
    const options = opts || {};
    const signal = options.signal || null;
    const progress = options.onProgress || (() => {});
    const origin = baseOrigin();

    const sameWork = (location.pathname || '').match(/\/works\/(\d+)/);
    const local = (sameWork && sameWork[1] === id) ? extractCurrentWork(id) : null;
    // AO3 Translator 同款：当前页有正文就就地导出，零请求、零跳转
    if (local) {
      const expected = expectedChapters(local.meta);
      progress({ current: local.chapters.length, total: Math.max(expected, local.chapters.length), title: '' });
      return assemble(local.meta, local.chapters, fmt, expected > 0 && local.chapters.length < expected);
    }

    // 不在作品页：复用已取回的页面或一次同源请求，就地解析正文
    let html = options.currentHtml || null;
    if (html) {
      const code = guardError(parseHTML(html));
      if (code) throw new Error(guardMessage(code));
    } else {
      html = await fetchWorkHtml(origin + '/works/' + id, signal);
    }
    const doc = parseHTML(html);
    const meta = parseMeta(doc, id, origin);
    let chapters = chaptersOnPage(doc);
    if (!chapters.length) {
      const body = doc.querySelector('#chapters > .userstuff, .userstuff');
      if (body) chapters = [{ title: 'Chapter 1', summary: '', notes: '', content: cleanHTML(body), endNotes: '' }];
    }
    if (!chapters.some(c => c.content || c.summary)) {
      throw new Error('请先打开该作品页，再点下载当前作品');
    }
    const expected = expectedChapters(meta);
    progress({ current: chapters.length, total: Math.max(expected, chapters.length), title: '' });
    return assemble(meta, chapters, fmt, expected > 0 && chapters.length < expected);
  }

  root.AO3CRFullExport = {
    buildFull: buildFull,
    parseMeta: parseMeta,
    parseChapterDoc: parseChapterDoc,
    fetchAllChapters: fetchAllChapters,
    fetchText: fetchText,
    buildEpub: buildEpub,
    buildHtml: buildHtml,
    metaPage: metaPage
  };
})(typeof window !== 'undefined' ? window : globalThis);


  /* ---- download ---- */
/* ao3reader - 作品下载（AZW3 / EPUB / HTML / MOBI / PDF） */
(function (root) {
  'use strict';

  const C = root.AO3CR;
  const FORMATS = ['azw3', 'epub', 'html', 'mobi', 'pdf'];

  function baseOrigin() { return C.siteOrigin(); }

  function toAbsolute(href, origin) {
    if (!href) return '';
    try {
      return new URL(href, (origin || baseOrigin()) + '/').href;
    } catch (e) {
      return '';
    }
  }

  function decodeEntities(s) {
    return String(s || '').replace(/&amp;/g, '&');
  }

  function detectCurrentWork() {
    const m = (location.pathname || '').match(/\/works\/(\d+)/);
    if (!m) return { id: '', title: '' };
    const titleEl = document.querySelector('h2.title, h4.heading a[href*="/works/"]');
    return {
      id: m[1],
      title: titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : ''
    };
  }

  /* 从作品页 HTML 中提取各格式下载链接，兼容相对路径、绝对路径与 HTML 实体 */
  function collectLinks(html, workId, origin) {
    const base = origin || baseOrigin();
    const out = {};
    const re = /href\s*=\s*["']([^"']*\/downloads\/(\d+)\/[^"']+\.(azw3|epub|html|mobi|pdf)(?:\?[^"']*)?)["']/gi;
    let m;
    while ((m = re.exec(html || ''))) {
      if (workId && m[2] !== workId) continue;
      const fmt = m[3].toLowerCase();
      if (!out[fmt]) out[fmt] = decodeEntities(toAbsolute(m[1], base));
    }
    return out;
  }

  function findDownloadLink(html, workId, format) {
    const fmt = String(format || 'epub').toLowerCase();
    return collectLinks(html, workId)[fmt] || '';
  }

  function inspectPage(html) {
    if (!html) return 'empty';
    if (/\/downloads\//i.test(html)) return 'ok';
    // 只看主内容区，避免顶栏常驻的 "Log in to the Archive" 误判为登录页
    let main = String(html);
    if (typeof DOMParser === 'function') {
      try {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const el = doc.querySelector('#main') || doc.body;
        if (el) main = el.textContent || '';
        if (doc.querySelector('#login, form#new_user_session, #adult-content-confirmation, .adult-content-confirmation')) {
          return doc.querySelector('#adult-content-confirmation, .adult-content-confirmation') ? 'adult' : 'login';
        }
      } catch (e) {}
    }
    if (/only available to (?:logged-in users|registered users)|Log in to the Archive to (?:view|read|download)/i.test(main)) return 'login';
    if (/This work could have adult content|adult content confirmation|I'?m over 18|Yes, Continue/i.test(main)) return 'adult';
    if (/Sorry, you don't have permission|Access denied|You don't have permission/i.test(main)) return 'permission';
    return 'ok';
  }

  function gmGet(url, done, resolve, reject) {
    GM_xmlhttpRequest({
      method: 'GET',
      url: url,
      timeout: 15000,
      onload: r => {
        if (r.status >= 200 && r.status < 300) done(resolve, r.responseText);
        else done(reject, new Error('无法打开作品页（HTTP ' + r.status + '）'));
      },
      onerror: () => done(reject, new Error('网络请求失败，请检查网络或站点可达性')),
      ontimeout: () => done(reject, new Error('请求超时'))
    });
  }

  function fetchHtml(url) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const done = (fn, v) => { if (!settled) { settled = true; fn(v); } };
      let sameOrigin = false;
      try { sameOrigin = new URL(url).origin === location.origin; } catch (e) {}
      const withFetch = () => {
        fetch(url, { credentials: 'include' }).then(r => {
          if (!r.ok) throw new Error('无法打开作品页（HTTP ' + r.status + '）');
          return r.text();
        }).then(t => done(resolve, t), done(reject));
      };
      // 同源 fetch 会自动带上登录态与年龄确认 cookie
      if (typeof fetch === 'function') {
        fetch(url, { credentials: 'include' }).then(r => {
          if (!r.ok) throw new Error('无法打开作品页（HTTP ' + r.status + '）');
          return r.text();
        }).then(t => done(resolve, t), e => {
          if (!sameOrigin && typeof GM_xmlhttpRequest === 'function') gmGet(url, done, resolve, reject);
          else done(reject, e);
        });
      } else if (typeof GM_xmlhttpRequest === 'function') {
        gmGet(url, done, resolve, reject);
      } else {
        done(reject, new Error('当前浏览器不支持下载请求'));
      }
    });
  }

  async function getDownloadUrl(workId, format) {
    const id = C.parseWorkId(workId);
    if (!id) throw new Error('请输入有效的作品 ID 或链接');
    const fmt = FORMATS.indexOf(String(format || 'epub').toLowerCase()) !== -1
      ? String(format).toLowerCase() : 'epub';
    const origin = baseOrigin();

    // 当前作品页已渲染下载链接时直接复用，省一次网络请求
    const localHtml = Array.from(document.querySelectorAll('a[href*="/downloads/"]'))
      .map(a => 'href="' + (a.getAttribute('href') || '') + '"').join(' ');
    const local = collectLinks(localHtml, id, origin);
    if (local[fmt]) return local[fmt];

    const html = await fetchHtml(origin + '/works/' + id);
    const state = inspectPage(html);
    if (state === 'login') throw new Error('请先打开该作品页并完成 AO3 登录，再点下载当前作品');
    if (state === 'adult') throw new Error('请先打开该作品页通过 AO3 年龄确认，再点下载当前作品');
    if (state === 'permission') throw new Error('该作品限制了访问，无法下载');
    const links = collectLinks(html, id, origin);
    if (links[fmt]) return links[fmt];
    throw new Error('未找到 ' + fmt.toUpperCase() + ' 下载链接，请先在浏览器中打开作品页');
  }

  // 防止把登录/年龄确认的 HTML 页面当成 EPUB 保存
  async function guardBlob(blob, name) {
    if (!blob || !/\.epub($|\?)/i.test(name || '')) return blob;
    if (blob.type && /text\/html/i.test(blob.type)) {
      throw new Error('下载返回的是网页而非 EPUB，请先在当前浏览器登录 AO3');
    }
    try {
      if (typeof blob.slice === 'function' && typeof blob.slice(0, 64).text === 'function') {
        const head = (await blob.slice(0, 64).text()).trim();
        if (/^<!doctype|^<html/i.test(head)) {
          throw new Error('下载返回的是网页而非 EPUB，请先在当前浏览器登录 AO3');
        }
      }
    } catch (e) {
      if (e && /返回的是网页/.test(e.message)) throw e;
    }
    return blob;
  }

  function saveUrl(url, name) {
    const L = root.AO3CRLocalExport;
    // 一律先取回 Blob 再同源保存，绝不让浏览器直接导航到 AO3 下载链接
    const viaBlob = () => L.fetchBlob(url)
      .then(b => guardBlob(b, name))
      .then(b => L.saveBlob(b, name));
    return new Promise((resolve, reject) => {
      if ((L && L.isIOS()) || typeof GM_download !== 'function') {
        viaBlob().then(resolve, reject);
        return;
      }
      try {
        GM_download({
          url: url,
          name: name || 'ao3-work',
          saveAs: false,
          onload: () => resolve({ ok: true, via: 'gm' }),
          onerror: () => viaBlob().then(resolve, reject),
          ontimeout: () => viaBlob().then(resolve, reject)
        });
      } catch (e) {
        viaBlob().then(resolve, reject);
      }
    });
  }

  function nameFromUrl(url, id, fmt) {
    const m = String(url || '').match(/\/downloads\/\d+\/([^?]+)/);
    if (!m) return 'ao3-' + id + '.' + fmt;
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }

  // 当前页已渲染的 AO3 官方下载链接：登录可见/限制级作品在当前页已通过鉴权，直接同源取回
  function currentPageLinks(id, origin) {
    const html = Array.from(document.querySelectorAll('a[href*="/downloads/"]'))
      .map(a => 'href="' + (a.getAttribute('href') || '') + '"').join(' ');
    return collectLinks(html, id, origin);
  }

  async function download(workId, format, opts) {
    const id = C.parseWorkId(workId);
    if (!id) throw new Error('请输入有效的作品 ID 或链接');
    const fmt = FORMATS.indexOf(String(format || 'epub').toLowerCase()) !== -1
      ? String(format).toLowerCase() : 'epub';
    const L = root.AO3CRLocalExport;
    const F = root.AO3CRFullExport;
    const origin = baseOrigin();
    const sameWork = (location.pathname || '').match(/\/works\/(\d+)/);
    const onWorkPage = !!(sameWork && sameWork[1] === id);

    // 1. 当前作品页就地取材：优先复用页面已给出的官方全本下载链接
    if (onWorkPage) {
      const native = currentPageLinks(id, origin)[fmt];
      if (native) {
        try {
          const name = nameFromUrl(native, id, fmt);
          await saveUrl(native, name);
          return { ok: true, local: true, via: 'native', full: true, chapters: 0, name: name };
        } catch (e) {
          if (e && e.name === 'AbortError') throw e;
          if (e && /返回的是网页|登录|年龄确认/.test(e.message || '')) throw e;
        }
      }
      // 2. 从当前页正文就地生成（EPUB / HTML）
      if (F && L && (fmt === 'epub' || fmt === 'html')) {
        try {
          const full = await F.buildFull(id, fmt, opts);
          if (full.partial) {
            throw new Error('当前页仅显示部分章节，请先点 AO3 的「Show All Chapters」或使用官方下载链接');
          }
          await L.saveBlob(full.blob, full.name);
          return { ok: true, local: true, full: true, partial: false, chapters: full.chapters, name: full.name, blob: full.blob };
        } catch (e) {
          if (e && e.name === 'AbortError') throw e;
          if (/登录|年龄确认|限制了访问|部分章节/.test(e.message || '')) throw e;
        }
      }
    }

    // 3. 非当前作品页：只做一次同源请求，就地取链接或正文
    let html = '';
    try {
      html = await fetchHtml(origin + '/works/' + id);
    } catch (e) {
      if (e && /登录|年龄确认|限制了访问/.test(e.message || '')) throw e;
    }
    if (html) {
      const state = inspectPage(html);
      if (state === 'login') throw new Error('请先打开该作品页并完成 AO3 登录，再点下载当前作品');
      if (state === 'adult') throw new Error('请先打开该作品页通过 AO3 年龄确认，再点下载当前作品');
      if (state === 'permission') throw new Error('该作品限制了访问，无法下载');
      const native = collectLinks(html, id, origin)[fmt];
      if (native) {
        await saveUrl(native, nameFromUrl(native, id, fmt));
        return { ok: true, url: native };
      }
      if (F && L && (fmt === 'epub' || fmt === 'html')) {
        const full = await F.buildFull(id, fmt, Object.assign({}, opts, { currentHtml: html }));
        if (full.partial) {
          throw new Error('当前页仅显示部分章节，请先打开作品全本视图或使用官方下载链接');
        }
        await L.saveBlob(full.blob, full.name);
        return { ok: true, local: true, full: true, partial: false, chapters: full.chapters, name: full.name, blob: full.blob };
      }
    }
    throw new Error('请先打开该作品页再下载');
  }

  root.AO3CRDownload = {
    FORMATS: FORMATS,
    detectCurrentWork: detectCurrentWork,
    getDownloadUrl: getDownloadUrl,
    download: download,
    findDownloadLink: findDownloadLink,
    collectLinks: collectLinks
  };
})(typeof window !== 'undefined' ? window : globalThis);


  /* ---- queue ---- */
/* ao3reader - 阅读队列与追更检查 */
(function (root) {
  'use strict';

  const C = root.AO3CR;
  const COOLDOWN_MS = 5 * 60 * 1000;
  let rateLimitUntil = 0;
  const LANES = ['later', 'reading', 'done'];

  function cancellableSleep(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal && signal.aborted) { reject(new Error('已取消')); return; }
      let timer = null;
      const onAbort = () => { clearTimeout(timer); reject(new Error('已取消')); };
      timer = setTimeout(() => {
        if (signal) signal.removeEventListener('abort', onAbort);
        resolve();
      }, Math.max(0, ms));
      if (signal) signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  function retryAfterMs(res) {
    const raw = res && res.headers && res.headers.get && res.headers.get('Retry-After');
    if (!raw) return 0;
    const sec = Number(raw);
    if (Number.isFinite(sec) && sec >= 0) return Math.min(sec * 1000, 60000);
    const d = Date.parse(raw);
    return Number.isFinite(d) ? Math.max(0, Math.min(d - Date.now(), 60000)) : 0;
  }

  /* 429 退避与冷却：指数退避 + 抖动，尊重 Retry-After，支持取消 */
  async function fetchWithBackoff(url, options) {
    const opts = options || {};
    const signal = opts.signal;
    const maxAttempts = 3;
    let attempt = 0;
    while (attempt < maxAttempts) {
      if (signal && signal.aborted) throw new Error('已取消');
      if (Date.now() < rateLimitUntil) {
        const err = new Error('AO3 请求过频，已暂停请求');
        err.cooldown = true;
        throw err;
      }
      let res;
      try {
        res = await fetch(url, opts);
      } catch (e) {
        if (signal && signal.aborted) throw new Error('已取消');
        attempt++;
        if (attempt >= maxAttempts) throw e;
        await cancellableSleep(400 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 300), signal);
        continue;
      }
      if (res.status === 429) {
        attempt++;
        if (attempt >= maxAttempts) {
          rateLimitUntil = Date.now() + COOLDOWN_MS;
          const err = new Error('AO3 请求过频，已暂停检查');
          err.cooldown = true;
          err.status = 429;
          throw err;
        }
        const wait = retryAfterMs(res) || Math.min(2000 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 500), 15000);
        await cancellableSleep(wait, signal);
        continue;
      }
      return res;
    }
    throw new Error('请求失败');
  }
  const LANE_LABEL = { later: '稍后再读', reading: '正在读', done: '已读' };

  function isTitleUsable(title) {
    const s = String(title == null ? '' : title).trim();
    return !!(s && !/^https?:\/\//i.test(s) && s.indexOf('archiveofourown.org') === -1);
  }

  function displayTitle(id, entry) {
    const t = entry && entry.title;
    return isTitleUsable(t) ? t : '作品 ' + id;
  }

  function getLane(queue, id) {
    const q = queue || {};
    for (const lane of LANES) {
      if (q[lane] && q[lane][id]) return lane;
    }
    return '';
  }

  function entryOf(queue, id) {
    const lane = getLane(queue, id);
    return lane ? queue[lane][id] : null;
  }

  function put(state, lane, info) {
    if (LANES.indexOf(lane) === -1) return state;
    const id = C.parseWorkId(info && info.id);
    if (!id) return state;
    const next = C.normalizeState(state);
    const old = entryOf(next.queue, id);
    for (const l of LANES) delete next.queue[l][id];
    next.queue[lane][id] = Object.assign({}, old, {
      id: id,
      title: isTitleUsable(info.title) ? info.title.trim() : (isTitleUsable(old && old.title) ? old.title.trim() : ''),
      href: (info.href || (old && old.href) || '/works/' + id).trim(),
      addedAt: (old && old.addedAt) || Date.now(),
      chapters: old ? old.chapters : '',
      updated: old ? old.updated : '',
      checkAt: old ? old.checkAt : 0,
      hasUpdate: false
    });
    return next;
  }

  function move(state, id, lane) {
    const entry = entryOf(state.queue, id);
    if (!entry) return state;
    return put(state, lane, entry);
  }

  function remove(state, id) {
    const next = C.normalizeState(state);
    for (const l of LANES) delete next.queue[l][id];
    return next;
  }

  function parseWorkPage(html) {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    const titleEl = doc.querySelector('h2.title');
    const chaptersEl = doc.querySelector('dl.stats dd.chapters');
    // 追更以 Updated 日期（dd.status）为准；仅当没有更新日期时才回退首章发布日期（p.datetime）
    const statusRaw = doc.querySelector('dl.stats dd.status');
    const statusText = statusRaw ? statusRaw.textContent.replace(/\s+/g, ' ').trim() : '';
    const statusIso = statusText.match(/(\d{4}-\d{2}-\d{2})/);
    const postedEl = doc.querySelector('p.datetime');
    const postedRaw = postedEl ? postedEl.textContent.replace(/\s+/g, ' ').trim() : '';
    const postedIso = postedRaw.match(/(\d{4}-\d{2}-\d{2})/);
    const updated = statusIso ? statusIso[1]
      : (postedIso ? postedIso[1] : (statusText ? statusText.replace(/^Updated:\s*/i, '') : ''));
    return {
      title: titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : '',
      chapters: chaptersEl ? chaptersEl.textContent.replace(/\s+/g, ' ').trim() : '',
      updated: updated
    };
  }

  async function checkUpdate(id, entry, signal) {
    try {
      const res = await fetchWithBackoff(C.siteOrigin() + '/works/' + id, { credentials: 'include', signal: signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const info = parseWorkPage(await res.text());
      const prevChapters = (entry && entry.chapters) || '';
      const prevUpdated = (entry && entry.updated) || '';
      const changed = !!(prevChapters || prevUpdated) &&
        ((info.chapters && prevChapters && info.chapters !== prevChapters) ||
         (info.updated && prevUpdated && info.updated !== prevUpdated));
      return {
        id: id,
        changed: changed,
        chapters: info.chapters || prevChapters,
        updated: info.updated || prevUpdated,
        title: info.title || (entry && entry.title) || '',
        prevChapters: prevChapters,
        prevUpdated: prevUpdated,
        checkAt: Date.now()
      };
    } catch (e) {
      return { id: id, error: e.message, cooldown: !!e.cooldown, checkAt: Date.now() };
    }
  }

  function fromContext(ctx, state) {
    const id = ctx && ctx.workId ? C.parseWorkId(ctx.workId) : '';
    if (!id) return null;
    const entry = entryOf(state.queue, id);
    return {
      id: id,
      title: (ctx && ctx.title) || (entry && entry.title) || '',
      href: '/works/' + id
    };
  }

  root.AO3CRQueue = {
    fetchWithBackoff: fetchWithBackoff,
    LANES: LANES,
    LANE_LABEL: LANE_LABEL,
    isTitleUsable: isTitleUsable,
    displayTitle: displayTitle,
    getLane: getLane,
    entryOf: entryOf,
    put: put,
    move: move,
    remove: remove,
    parseWorkPage: parseWorkPage,
    checkUpdate: checkUpdate,
    fromContext: fromContext
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AO3CRQueue;
})(typeof window !== 'undefined' ? window : globalThis);


  /* ---- inline-list ---- */
/* ao3reader - 列表页内嵌搜索与排序 */
(function (root) {
  'use strict';

  const C = root.AO3CR;
  const ORIGIN = 'https://archiveofourown.org';
  const SORT_KEYS = ['default', 'kudos', 'hits', 'comments', 'bookmarks', 'words', 'posted', 'updated'];

  function isListPage() {
    const p = location.pathname || '';
    return /\/users\/[^/]+\/(marked_for_later|readings|bookmarks)(\/|$)/.test(p) ||
      /\/works(\/|$)/.test(p);
  }

  function create(opts) {
    const getWork = opts.getWork;
    const onQuery = opts.onQuery || (() => {});
    const onOrder = opts.onOrder || (() => {});

    if (!isListPage()) return null;
    if (document.getElementById('ao3cr-inline-bar')) return null;
    const list = document.querySelector('ol.work.index.group, ol.work-index, ol.works-index');
    if (!list) return null;

    const bar = document.createElement('div');
    bar.className = 'ao3reader-inline-bar';
    bar.id = 'ao3cr-inline-bar';
    bar.innerHTML =
      '<div class="ao3reader-inline-search">' +
        '<svg viewBox="0 0 20 20" width="15" height="15" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12.8 12.8 17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
        '<input type="search" data-il="q" aria-label="筛选列表" placeholder="筛选">' +
      '</div>' +
      '<select data-il="sort" aria-label="排序方式">' +
        SORT_KEYS.map(k => '<option value="' + k + '">' + (k === 'default' ? '默认' :
          (C.SORT_OPTIONS.find(s => s.key === k) || {}).label) + '</option>').join('') +
      '</select>' +
      '<button type="button" class="ao3reader-icon-btn" data-il="dir" title="降序" aria-label="切换排序方向">↓</button>' +
      '<button type="button" class="ao3reader-inline-all" data-il="all" title="载入全部页的作品">全部页</button>';

    list.parentNode.insertBefore(bar, list);

    let query = '';
    let sort = 'default';
    let dir = 'desc';
    let allLoaded = false;
    let loading = false;
    let orderTimer = null;

    const qInput = bar.querySelector('[data-il="q"]');
    const sortSel = bar.querySelector('[data-il="sort"]');
    const dirBtn = bar.querySelector('[data-il="dir"]');
    const allBtn = bar.querySelector('[data-il="all"]');

    function valueOf(work, key) {
      if (!work) return 0;
      const st = work.stats || {};
      switch (key) {
        case 'kudos': return st.kudosNum || 0;
        case 'hits': return st.hitsNum || 0;
        case 'comments': return st.commentsNum || 0;
        case 'bookmarks': return st.bookmarksNum || 0;
        case 'words': return st.wordsNum || 0;
        case 'posted': return work.publishedTime || 0;
        case 'updated': return work.updatedTime || 0;
        default: return 0;
      }
    }

    function applyOrder() {
      clearTimeout(orderTimer);
      orderTimer = setTimeout(() => {
        const lists = Array.from(document.querySelectorAll('ol.work.index.group, ol.work-index, ol.works-index'));
        for (const ol of lists) {
          const items = Array.from(ol.querySelectorAll(':scope > li.work.blurb, :scope > li.bookmark.blurb'));
          if (!items.length) continue;
          items.forEach(li => {
            if (!li.hasAttribute('data-ao3cr-order')) {
              li.setAttribute('data-ao3cr-order', String(Array.from(ol.children).indexOf(li)));
            }
          });
          if (sort === 'default') {
            items.sort((a, b) => Number(a.getAttribute('data-ao3cr-order')) - Number(b.getAttribute('data-ao3cr-order')));
          } else {
            const sign = dir === 'asc' ? 1 : -1;
            items.sort((a, b) => {
              const va = valueOf(getWork(a), sort);
              const vb = valueOf(getWork(b), sort);
              if (va !== vb) return sign * (va - vb);
              return Number(a.getAttribute('data-ao3cr-order')) - Number(b.getAttribute('data-ao3cr-order'));
            });
          }
          const frag = document.createDocumentFragment();
          items.forEach(li => frag.appendChild(li));
          ol.appendChild(frag);
        }
        onOrder();
      }, 30);
    }

    qInput.addEventListener('input', () => {
      query = C.normalizeText(qInput.value);
      onQuery(query);
    });
    sortSel.addEventListener('change', () => { sort = sortSel.value; applyOrder(); });
    dirBtn.addEventListener('click', () => {
      dir = dir === 'desc' ? 'asc' : 'desc';
      dirBtn.textContent = dir === 'desc' ? '↓' : '↑';
      dirBtn.title = dir === 'desc' ? '降序' : '升序';
      dirBtn.setAttribute('aria-label', dir === 'desc' ? '降序' : '升序');
      applyOrder();
    });

    const NEXT_PAGE = '.pagination li.next a, .pagination a.next, ol.pagination > li:not(.current):not(.disabled) a[href*="page="]';

    function hasNextPage() {
      return !!document.querySelector(NEXT_PAGE);
    }

    allBtn.hidden = !hasNextPage();

    let loadJob = null;
    allBtn.addEventListener('click', async () => {
      if (loading) {
        if (loadJob) loadJob.cancelled = true;
        return;
      }
      if (allLoaded) return;
      loading = true;
      const job = { cancelled: false, controller: null };
      loadJob = job;
      allBtn.textContent = '0/20';
      allBtn.title = '点击停止';
      const target = document.querySelector('ol.work.index.group, ol.work-index, ol.works-index');
      const existing = new Set();
      target.querySelectorAll('li.work.blurb, li.bookmark.blurb').forEach(li => {
        const w = getWork(li);
        if (w) existing.add(w.id);
      });
      try {
        const base = new URL(location.href);
        const currentPage = parseInt(base.searchParams.get('page') || '1', 10) || 1;
        let loadedPages = 0;
        for (let page = 1; page <= 20; page++) {
          if (job.cancelled) break;
          // 从第 1 页补齐，避免用户在第 2 页及之后载入时漏掉前面页的作品
          if (page === currentPage) { loadedPages++; continue; }
          const u = new URL(base.href);
          u.searchParams.set('page', String(page));
          const controller = typeof AbortController === 'function' ? new AbortController() : null;
          job.controller = controller;
          const res = await fetch(u.href, { credentials: 'include', signal: controller && controller.signal });
          if (!res.ok) break;
          const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
          const nodes = Array.from(doc.querySelectorAll('li.work.blurb, li.bookmark.blurb'));
          if (!nodes.length) break;
          let added = 0;
          for (const node of nodes) {
            const w = getWork(node);
            const id = w ? w.id : '';
            if (id && existing.has(id)) continue;
            if (id) existing.add(id);
            target.appendChild(document.importNode(node, true));
            added++;
          }
          loadedPages++;
          allBtn.textContent = loadedPages + '/20';
          if (!added || !doc.querySelector(NEXT_PAGE)) break;
          await new Promise(r => setTimeout(r, 250));
        }
      } catch (e) {}
      if (job.controller) { try { job.controller.abort(); } catch (e) {} }
      allBtn.textContent = '全部页';
      allBtn.title = '载入全部页的作品';
      allLoaded = !job.cancelled;
      allBtn.hidden = allLoaded;
      loading = false;
      loadJob = null;
      applyOrder();
      onOrder();
    });

    return {
      matches: function (work) {
        if (!query) return true;
        const fields = [work.title, work.summary]
          .concat(work.authors || [])
          .concat(work.relationships || [])
          .concat((work.tags || []).map(t => t.name))
          .concat(work.series || []);
        return fields.some(f => C.normalizeText(f).includes(query));
      },
      applyOrder: applyOrder,
      refreshAllButton: function () { if (!allLoaded && !loading) allBtn.hidden = !hasNextPage(); },
      bar: bar
    };
  }

  root.AO3CRInlineList = { create: create, isListPage: isListPage };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AO3CRInlineList;
})(typeof window !== 'undefined' ? window : globalThis);


  /* ---- sidebar ---- */
/* ao3reader - 可拖动玻璃悬浮按钮与功能抽屉 */
(function (root) {
  'use strict';

  const C = root.AO3CR;
  const D = root.AO3CRDownload;
  const R = root.AO3CRReading;
  const Q = root.AO3CRQueue;

  const TABS = [
    { key: 'filter', label: '过滤' },
    { key: 'queue', label: '队列' },
    { key: 'search', label: '搜索' },
    { key: 'reading', label: '排版' },
    { key: 'download', label: '下载' },
    { key: 'prefs', label: '设置' }
  ];

  const CONDITION_DEFS = [
    { key: 'word', label: '字数', body: '<input type="number" min="0" data-f="wordMin" aria-label="最少字数" placeholder="最少"> <span>~</span> <input type="number" min="0" data-f="wordMax" aria-label="最多字数" placeholder="最多">' },
    { key: 'kudos', label: 'Kudos', body: '<input type="number" min="0" data-f="kudosMin" aria-label="最少 Kudos" placeholder="至少">' },
    { key: 'hits', label: 'Hits', body: '<input type="number" min="0" data-f="hitsMin" aria-label="最少 Hits" placeholder="至少">' },
    { key: 'comments', label: '评论', body: '<input type="number" min="0" data-f="commentsMin" aria-label="最少评论" placeholder="至少">' },
    { key: 'bookmarks', label: '书签', body: '<input type="number" min="0" data-f="bookmarksMin" aria-label="最少书签" placeholder="至少">' },
    { key: 'date', label: '更新日期', body: '<input type="date" data-f="dateFrom" aria-label="起始日期"> <span>~</span> <input type="date" data-f="dateTo" aria-label="截止日期">' },
    { key: 'complete', label: '完结', body: '<select data-f="complete" aria-label="完结状态"><option value="">不限</option><option value="T">已完结</option><option value="F">连载中</option></select>' },
    { key: 'single', label: '单章', body: '<label class="ao3reader-inline"><input type="checkbox" data-f="singleChapter" value="T"> 单章节</label>' },
    { key: 'language', label: '语言', body: '<select data-f="language" aria-label="语言"><option value="">不限</option>' + C.LANGUAGE_OPTIONS.map(o => '<option value="' + o.id + '">' + C.escapeHtml(o.label) + '</option>').join('') + '</select>' },
    { key: 'rating', label: '分级', body: '<select data-f="rating" aria-label="分级"><option value="">不限</option>' + C.RATING_OPTIONS.map(o => '<option value="' + o.id + '">' + C.escapeHtml(o.label) + '</option>').join('') + '</select>' },
    { key: 'include', label: '包含', body: '<input type="text" data-f="includeText" aria-label="包含关键词或 Tag">' },
    { key: 'exclude', label: '排除', body: '<input type="text" data-f="excludeTags" aria-label="排除 CP 或 Tag" placeholder="逗号分隔">' },
    { key: 'excludeAnonymous', label: '匿名作者', body: '<label class="ao3reader-inline"><input type="checkbox" data-f="excludeAnonymous"> 排除匿名</label>' },
    { key: 'excludeOrphan', label: '遗弃作品', body: '<label class="ao3reader-inline"><input type="checkbox" data-f="excludeOrphan"> 排除遗弃</label>' },
    { key: 'otp', label: '单一 CP', body: '<label class="ao3reader-inline"><input type="checkbox" data-f="otp"> 仅单一 CP</label>' }
  ];

  const TYPE_NAME = { tag: 'Tag / CP', keyword: '关键词', author: '作者', fandom: 'Fandom', work: '作品' };
  const MATCH_NAME = { exact: '精确', contains: '包含', regex: '正则' };
  const SCOPE_NAME = { all: '全部', relationship: 'CP 关系', tag: '标签', title: '标题', author: '作者', summary: '摘要', fandom: 'Fandom' };
  const ACTION_NAME = { hide: '隐藏', collapse: '折叠' };

  const ICON = {
    dock: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="9" cy="7" r="2.3" fill="currentColor"/><circle cx="15" cy="12" r="2.3" fill="currentColor"/><circle cx="8" cy="17" r="2.3" fill="currentColor"/></svg>',
    info: '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10 9v5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="10" cy="6" r="1" fill="currentColor"/></svg>',
    refresh: '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M16.5 10a6.5 6.5 0 1 1-1.9-4.6M16.5 3.5V7h-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mute: '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.8 12.2 12.2 3.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
  };

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function escapeAttr(s) { return C.escapeHtml(s); }

  function create(opts) {
    const getState = opts.getState;
    const setState = opts.setState;
    const getMeta = opts.getMeta || (() => C.normalizeMeta(null));
    const setMeta = opts.setMeta || (() => {});
    const getCounts = opts.getCounts || (() => ({ total: 0, rule: 0, read: 0, bookmarked: 0, hidden: 0, collapsed: 0 }));
    const getContext = opts.getContext || (() => ({}));
    const onOpenUrl = opts.onOpenUrl || (url => { location.href = url; });

    const dock = document.createElement('button');
    dock.type = 'button';
    dock.className = 'ao3reader-dock';
    dock.id = 'ao3cr-dock';
    dock.setAttribute('aria-label', 'ao3reader');
    dock.title = 'ao3reader（按 K 展开，拖动可移动）';
    dock.innerHTML = ICON.dock + '<span class="ao3reader-dock-badge" data-badge hidden></span>';

    const drawer = document.createElement('aside');
    drawer.className = 'ao3reader-drawer';
    drawer.id = 'ao3cr-drawer';
    drawer.setAttribute('aria-label', 'ao3reader');
    drawer.innerHTML =
      '<div class="ao3reader-head ao3reader-card">' +
        '<span class="ao3reader-brand">ao3reader</span>' +
        '<div class="ao3reader-head-actions">' +
          '<button type="button" class="ao3reader-icon-btn" data-close title="收起" aria-label="收起">×</button>' +
        '</div>' +
      '</div>' +
      '<nav class="ao3reader-tabs ao3reader-card" aria-label="功能">' +
        TABS.map(t => '<button type="button" class="ao3reader-tab' + (t.key === 'filter' ? ' is-active' : '') + '" data-tab="' + t.key + '">' + t.label + '</button>').join('') +
      '</nav>' +
      '<div class="ao3reader-body">' +
        /* 过滤 */
        '<section class="ao3reader-pane is-active" data-pane="filter">' +
          '<div class="ao3reader-card" data-quick-card hidden>' +
            '<div class="ao3reader-btn-row" data-quick-row></div>' +
          '</div>' +
          '<div class="ao3reader-card">' +
            '<div class="ao3reader-card-title">' +
              '<h3>添加规则</h3>' +
              '<button type="button" class="ao3reader-icon-btn is-active" data-r-variant title="CP 精确匹配包含逆序与连写变体" aria-label="CP 逆序与连写变体" aria-pressed="true">↔</button>' +
            '</div>' +
            '<div class="ao3reader-form">' +
              '<div class="ao3reader-row">' +
                '<label class="ao3reader-grow">类型<select data-r="type">' +
                  '<option value="tag">Tag / CP</option><option value="keyword">关键词</option>' +
                  '<option value="author">作者</option><option value="fandom">Fandom</option><option value="work">作品 ID</option>' +
                '</select></label>' +
                '<label>方式<select data-r="match">' +
                  '<option value="exact">精确</option><option value="contains">包含</option><option value="regex">正则</option>' +
                '</select></label>' +
                '<label data-r-scope-wrap>范围<select data-r="scope">' +
                  '<option value="relationship">CP 关系</option><option value="fandom">Fandom</option>' +
                  '<option value="tag">全部标签</option><option value="title">标题</option>' +
                  '<option value="summary">摘要</option><option value="all">全部字段</option>' +
                '</select></label>' +
              '</div>' +
              '<div class="ao3reader-row">' +
                '<label class="ao3reader-grow">内容<input type="text" data-r="value" placeholder="甲/乙"></label>' +
                '<div class="ao3reader-seg" role="group" aria-label="处理方式">' +
                  '<button type="button" class="ao3reader-seg-btn is-active" data-action="hide" title="完全隐藏" aria-pressed="true">隐藏</button>' +
                  '<button type="button" class="ao3reader-seg-btn" data-action="collapse" title="折叠为一行" aria-pressed="false">折叠</button>' +
                '</div>' +
                '<button type="button" class="ao3reader-btn primary" data-r-add>添加</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="ao3reader-card">' +
            '<div class="ao3reader-card-title">' +
              '<h3>规则 <span class="ao3reader-count" data-r-count>0</span></h3>' +
              '<div class="ao3reader-head-actions">' +
                '<button type="button" class="ao3reader-text-btn" data-reveal title="临时显示被屏蔽内容" aria-pressed="false">临时显示</button>' +
                '<button type="button" class="ao3reader-text-btn danger" data-r-clear>清空</button>' +
              '</div>' +
            '</div>' +
            '<input type="search" class="ao3reader-full-input" data-r-filter aria-label="筛选规则" placeholder="筛选规则">' +
            '<div class="ao3reader-list" data-r-list></div>' +
          '</div>' +
          '<div class="ao3reader-card" data-allow-card hidden>' +
            '<div class="ao3reader-card-title">' +
              '<h3>仍然显示 <span class="ao3reader-count" data-allow-count>0</span></h3>' +
              '<button type="button" class="ao3reader-text-btn" data-allow-clear>清除</button>' +
            '</div>' +
            '<div class="ao3reader-list" data-allow-list></div>' +
          '</div>' +
        '</section>' +

        /* 队列 */
        '<section class="ao3reader-pane" data-pane="queue">' +
          '<div class="ao3reader-card">' +
            '<div class="ao3reader-card-title">' +
              '<h3>加入队列</h3>' +
              '<button type="button" class="ao3reader-icon-btn" data-sync-mfl title="从 AO3 同步稍后再读" aria-label="从 AO3 同步稍后再读">' + ICON.refresh + '</button>' +
            '</div>' +
            '<div class="ao3reader-btn-row" data-queue-current hidden></div>' +
            '<div class="ao3reader-row">' +
              '<label class="ao3reader-grow">作品 ID / 链接<input type="text" data-q-id placeholder="12345678"></label>' +
              '<button type="button" class="ao3reader-btn" data-q-add>加入</button>' +
            '</div>' +
          '</div>' +
          '<div class="ao3reader-kanban" data-kanban>' +
            Q.LANES.map(lane =>
              '<div class="ao3reader-lane" data-lane="' + lane + '">' +
                '<div class="ao3reader-lane-head"><h4>' + Q.LANE_LABEL[lane] + '</h4><span class="ao3reader-count" data-lane-count="' + lane + '">0</span></div>' +
                '<div class="ao3reader-lane-list" data-lane-list="' + lane + '"></div>' +
              '</div>'
            ).join('') +
          '</div>' +
          '<div class="ao3reader-btn-row">' +
            '<button type="button" class="ao3reader-btn" data-check-all>检查追更</button>' +
          '</div>' +
        '</section>' +

        /* 搜索 */
        '<section class="ao3reader-pane" data-pane="search">' +
          '<div class="ao3reader-card">' +
            '<div class="ao3reader-seg" role="group" aria-label="搜索范围">' +
              '<button type="button" class="ao3reader-seg-btn is-active" data-s-mode="tag">当前 CP</button>' +
              '<button type="button" class="ao3reader-seg-btn" data-s-mode="search">输入搜索</button>' +
            '</div>' +
            '<div data-s-pane="tag">' +
              '<label class="ao3reader-field">CP / Tag<input type="text" data-s="tag" placeholder="甲/乙"></label>' +
              '<div class="ao3reader-chips" data-s-chips></div>' +
            '</div>' +
            '<div data-s-pane="search" hidden>' +
              '<label class="ao3reader-field">CP 名 / 关键词<input type="text" data-s="cp" placeholder="甲/乙"></label>' +
              '<div class="ao3reader-row">' +
                '<label class="ao3reader-grow">字段<select data-s="cpField"><option value="relationship_names">关系标签</option><option value="query">任意字段</option></select></label>' +
                '<label class="ao3reader-grow">多 CP<select data-s="cpJoin"><option value="AND">AND</option><option value="OR">OR</option></select></label>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="ao3reader-card">' +
            '<h3>排序</h3>' +
            '<div class="ao3reader-sort-grid">' +
              C.SORT_OPTIONS.map(s => '<button type="button" class="ao3reader-sort-btn' + (s.key === 'kudos' ? ' is-active' : '') + '" data-sort="' + s.key + '">' + C.escapeHtml(s.label) + '</button>').join('') +
            '</div>' +
            '<div class="ao3reader-seg ao3reader-dir" role="group" aria-label="排序方向">' +
              '<button type="button" class="ao3reader-seg-btn is-active" data-dir="desc" title="降序" aria-label="降序">↓</button>' +
              '<button type="button" class="ao3reader-seg-btn" data-dir="asc" title="升序" aria-label="升序">↑</button>' +
            '</div>' +
          '</div>' +
          '<div class="ao3reader-card">' +
            '<h3>筛选</h3>' +
            '<div class="ao3reader-conds">' +
              CONDITION_DEFS.map(d =>
                '<div class="ao3reader-cond" data-cond="' + d.key + '">' +
                  '<label class="ao3reader-cond-head"><input type="checkbox" data-on="' + d.key + '"> ' + C.escapeHtml(d.label) + '</label>' +
                  '<div class="ao3reader-cond-body">' + d.body + '</div>' +
                '</div>'
              ).join('') +
            '</div>' +
          '</div>' +
          '<div class="ao3reader-card">' +
            '<textarea readonly rows="3" data-s-url aria-label="AO3 搜索链接"></textarea>' +
            '<div class="ao3reader-btn-row">' +
              '<button type="button" class="ao3reader-btn" data-s-copy>复制链接</button>' +
              '<button type="button" class="ao3reader-btn primary" data-s-go>打开</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        /* 排版 */
        '<section class="ao3reader-pane" data-pane="reading">' +
          '<div class="ao3reader-card">' +
            '<div class="ao3reader-card-title">' +
              '<h3>正文排版</h3>' +
              '<label class="ao3reader-inline"><input type="checkbox" data-read="enabled"> 启用</label>' +
            '</div>' +
            '<div class="ao3reader-slider"><label>字号 <b data-val="fontSize"></b></label><input type="range" min="12" max="28" step="1" data-read="fontSize" aria-label="字号"></div>' +
            '<div class="ao3reader-slider"><label>行高 <b data-val="lineHeight"></b></label><input type="range" min="1.2" max="2.4" step="0.1" data-read="lineHeight" aria-label="行高"></div>' +
            '<div class="ao3reader-slider"><label>段间距 <b data-val="paragraphGap"></b></label><input type="range" min="0" max="2.5" step="0.1" data-read="paragraphGap" aria-label="段间距"></div>' +
            '<div class="ao3reader-slider"><label>字间距 <b data-val="letterSpacing"></b></label><input type="range" min="0" max="0.15" step="0.01" data-read="letterSpacing" aria-label="字间距"></div>' +
            '<div class="ao3reader-slider"><label>首行缩进 <b data-val="indent"></b></label><input type="range" min="0" max="2" step="0.1" data-read="indent" aria-label="首行缩进"></div>' +
            '<div class="ao3reader-slider"><label>正文宽度 <b data-val="maxWidth"></b></label><input type="range" min="560" max="1100" step="20" data-read="maxWidth" aria-label="正文宽度"></div>' +
          '</div>' +
          '<div class="ao3reader-card">' +
            '<div class="ao3reader-row">' +
              '<label class="ao3reader-grow">字体<select data-read="fontFamily"><option value="default">默认</option><option value="serif">宋体</option><option value="sans">黑体</option><option value="kai">楷体</option><option value="mono">等宽</option></select></label>' +
              '<label class="ao3reader-grow">对齐<select data-read="align"><option value="default">默认</option><option value="left">左对齐</option><option value="justify">两端对齐</option></select></label>' +
            '</div>' +
            '<div class="ao3reader-seg ao3reader-theme-row" role="group" aria-label="底色">' +
              '<button type="button" class="ao3reader-seg-btn" data-theme="default" title="默认底色" aria-label="默认底色">默认</button>' +
              '<button type="button" class="ao3reader-seg-btn" data-theme="paper" title="暖纸底色" aria-label="暖纸底色">暖纸</button>' +
              '<button type="button" class="ao3reader-seg-btn" data-theme="night" title="夜间底色" aria-label="夜间底色">夜间</button>' +
            '</div>' +
            '<button type="button" class="ao3reader-btn sm" data-read-reset>恢复默认排版</button>' +
          '</div>' +
        '</section>' +

        /* 下载 */
        '<section class="ao3reader-pane" data-pane="download">' +
          '<div class="ao3reader-card">' +
            '<div class="ao3reader-card-title">' +
              '<h3>下载作品</h3>' +
              '<span class="ao3reader-info" title="优先复用 AO3 官方全本下载链接（5 种格式），无跳转；登录可见与限制级作品请先在当前浏览器登录并完成年龄确认" aria-label="优先复用 AO3 官方全本下载链接（5 种格式），无跳转；登录可见与限制级作品请先在当前浏览器登录并完成年龄确认">' + ICON.info + '</span>' +
            '</div>' +
            '<div class="ao3reader-btn-row" data-dl-current hidden></div>' +
            '<label class="ao3reader-field">作品 ID / 链接<input type="text" data-dl-id placeholder="12345678"></label>' +
            '<div class="ao3reader-row">' +
              '<label class="ao3reader-grow">格式<select data-dl-format><option value="epub">EPUB</option><option value="azw3">AZW3</option><option value="html">HTML</option><option value="mobi">MOBI</option><option value="pdf">PDF</option></select></label>' +
              '<button type="button" class="ao3reader-btn" data-dl-go>下载</button>' +
            '</div>' +
            '<div class="ao3reader-status" data-dl-status></div>' +
          '</div>' +
        '</section>' +

        /* 设置 */
        '<section class="ao3reader-pane" data-pane="prefs">' +
          '<div class="ao3reader-card">' +
            '<div class="ao3reader-toggles">' +
              '<label><input type="checkbox" data-k="enabled"> 启用过滤</label>' +
              '<label><input type="checkbox" data-k="showDockBadge"> 显示隐藏篇数</label>' +
              '<label><input type="checkbox" data-k="hideRead"> 隐藏已读</label>' +
              '<label><input type="checkbox" data-k="hideBookmarked"> 隐藏已收藏</label>' +
              '<label><input type="checkbox" data-k="autoMarkRead"> 点标题标记已读</label>' +
              '<label><input type="checkbox" data-k="blockAnonymous"> 屏蔽匿名作者</label>' +
            '</div>' +
          '</div>' +
          '<div class="ao3reader-card">' +
            '<label class="ao3reader-field">AO3 用户名<input type="text" data-ao3-user placeholder="login"></label>' +
            '<div class="ao3reader-btn-row">' +
              '<button type="button" class="ao3reader-btn" data-sync="bookmarks">同步书签</button>' +
              '<button type="button" class="ao3reader-btn" data-sync="readings">同步阅读历史</button>' +
            '</div>' +
            '<div class="ao3reader-status" data-sync-status></div>' +
          '</div>' +
          '<div class="ao3reader-card">' +
            '<div class="ao3reader-btn-row">' +
              '<button type="button" class="ao3reader-btn" data-export>导出</button>' +
              '<button type="button" class="ao3reader-btn" data-import>导入</button>' +
              '<input type="file" data-import-file accept="application/json" hidden>' +
              '<button type="button" class="ao3reader-btn danger" data-reset>重置全部</button>' +
            '</div>' +
            '<div class="ao3reader-status" data-prefs-status></div>' +
          '</div>' +
        '</section>' +
      '</div>' +
      '<div class="ao3reader-toast" data-toast role="status"></div>';

    document.body.appendChild(dock);
    document.body.appendChild(drawer);

    const $ = sel => drawer.querySelector(sel);
    const $$ = sel => Array.from(drawer.querySelectorAll(sel));

    let searchCfg = (getState().settings || {}).searchConfig || {
      mode: 'tag', tag: '', cp: '', cpField: 'relationship_names', cpJoin: 'AND',
      sort: 'kudos', direction: 'desc', conditions: {}, filters: {}
    };
    let ruleAction = 'hide';
    let activeTab = 'filter';
    let checking = false;

    function toast(text) {
      const el = $('[data-toast]');
      el.textContent = text;
      el.classList.add('is-show');
      clearTimeout(toast._t);
      toast._t = setTimeout(() => el.classList.remove('is-show'), 2400);
    }

    function setBadge(counts) {
      const badge = dock.querySelector('[data-badge]');
      const st = getState();
      const n = counts.hidden + (counts.collapsed || 0);
      badge.hidden = !(st.settings.showDockBadge && n > 0);
      badge.textContent = n > 99 ? '99+' : String(n);
      dock.classList.toggle('is-disabled', !st.settings.enabled);
      const revealBtn = $('[data-reveal]');
      if (revealBtn) {
        revealBtn.classList.toggle('is-active', !!st.settings.revealBlocked);
        revealBtn.setAttribute('aria-pressed', st.settings.revealBlocked ? 'true' : 'false');
      }
    }

    const DOCK_EDGE = 10;
    const SNAP_THRESHOLD = 40;
    const SAFE_MARGIN = 16;
    const RETRACT_MARGIN = 10;
    const AUTO_SNAP_MS = 2000;
    function dockWidth() { return dock.offsetWidth || 38; }
    function dockHeight() { return dock.offsetHeight || 38; }
    function visibleArea() {
      const vv = window.visualViewport;
      if (vv && vv.height > 0) {
        const left = vv.offsetLeft || 0;
        const top = vv.offsetTop || 0;
        const width = vv.width || window.innerWidth;
        const height = vv.height || window.innerHeight;
        return { left: left, top: top, width: width, height: height, right: left + width, bottom: top + height };
      }
      return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight, right: window.innerWidth, bottom: window.innerHeight };
    }
    function keyboardOpen() {
      const vv = window.visualViewport;
      return !!(vv && vv.height > 0 && window.innerHeight - vv.height >= 120);
    }
    // 软键盘占用高度写入 CSS 变量，抽屉与 toast 同步上移，避免遮住输入框
    function syncViewportInset() {
      const vv = window.visualViewport;
      const inset = vv && vv.height > 0 ? Math.max(0, Math.round(window.innerHeight - vv.height - (vv.offsetTop || 0))) : 0;
      try { document.documentElement.style.setProperty('--ao3reader-kb-inset', inset + 'px'); } catch (e) {}
    }
    function baseHeight(area) {
      return Math.max(window.innerHeight || 0, area ? area.bottom : 0, 1);
    }
    function snappedX(side, area, inset) {
      const a = area || visibleArea();
      const pad = DOCK_EDGE + (inset || 0);
      return side === 'left' ? a.left + pad : Math.max(a.left + DOCK_EDGE, a.right - dockWidth() - pad);
    }

    function applyDockPos() {
      if (drawer.classList.contains('is-open')) { positionDockForDrawer(true); return; }
      const pos = getState().settings.dockPos;
      const area = visibleArea();
      const maxY = Math.max(area.top + 4, area.bottom - dockHeight() - 4);
      const side = pos && pos.side === 'left' ? 'left' : 'right';
      const x = snappedX(side, area, dock.classList.contains('is-active') ? RETRACT_MARGIN : 0);
      let y = pos
        ? (Number.isFinite(pos.yRatio) ? pos.yRatio * baseHeight(area) : pos.y)
        : Math.max(4, (area.bottom - dockHeight()) / 2);
      y = clamp(y, area.top + 4, maxY);
      // 软键盘弹出时，若计算后的位置被键盘区覆盖，上移到可见区顶部避免挡住输入框
      if (keyboardOpen() && y > area.bottom - dockHeight() - 4) {
        y = clamp(area.top + 12, area.top + 4, maxY);
      }
      dock.dataset.side = side;
      dock.style.left = Math.round(x) + 'px';
      dock.style.top = Math.round(y) + 'px';
    }

    let drag = null;
    let suppressClick = false;
    dock.addEventListener('pointerdown', ev => {
      if (ev.button !== 0 || drawer.classList.contains('is-open')) return;
      const rect = dock.getBoundingClientRect();
      const ox = parseFloat(dock.style.left) || rect.left || 0;
      const oy = parseFloat(dock.style.top) || rect.top || 0;
      drag = { sx: ev.clientX, sy: ev.clientY, ox: ox, oy: oy, x: ox, y: oy, moved: false, id: ev.pointerId };
      try { dock.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    dock.addEventListener('pointermove', ev => {
      if (!drag) return;
      const dx = ev.clientX - drag.sx;
      const dy = ev.clientY - drag.sy;
      if (!drag.moved && Math.hypot(dx, dy) > 4) drag.moved = true;
      if (!drag.moved) return;
      ev.preventDefault();
      const area = visibleArea();
      const x = clamp(drag.ox + dx, area.left + 4, Math.max(area.left + 4, area.right - dockWidth() - 4));
      const y = clamp(drag.oy + dy, area.top + 4, Math.max(area.top + 4, area.bottom - dockHeight() - 4));
      drag.x = Math.round(x);
      drag.y = Math.round(y);
      dock.style.left = drag.x + 'px';
      dock.style.top = drag.y + 'px';
      dock.classList.add('is-dragging');
    });
    function endDrag() {
      if (!drag) return;
      const moved = drag.moved;
      const px = drag.x;
      const py = drag.y;
      try { dock.releasePointerCapture(drag.id); } catch (e) {}
      drag = null;
      dock.classList.remove('is-dragging');
      let corner = false;
      if (moved) {
        const area = visibleArea();
        let y = clamp(py, area.top + 4, Math.max(area.top + 4, area.bottom - dockHeight() - 4));
        const side = (px + dockWidth() / 2) < (area.left + area.width / 2) ? 'left' : 'right';
        // 角落保护：同时贴到上下边时弹开安全距离，保持完全显示，避免被系统手势吞掉
        if (y - area.top < SNAP_THRESHOLD || area.bottom - (y + dockHeight()) < SNAP_THRESHOLD) {
          corner = true;
          y = clamp(y, area.top + SAFE_MARGIN, Math.max(area.top + SAFE_MARGIN, area.bottom - dockHeight() - SAFE_MARGIN));
        }
        const x = snappedX(side, area);
        dock.style.left = Math.round(x) + 'px';
        dock.style.top = Math.round(y) + 'px';
        const st = getState();
        st.settings.dockPos = {
          x: Math.round(x),
          y: Math.round(y),
          yRatio: Math.round(y / baseHeight(area) * 1000) / 1000,
          side: side
        };
        setState(st);
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
      }
      if (corner) activateDock(); else snapDock();
    }
    dock.addEventListener('pointerup', endDrag);
    dock.addEventListener('pointercancel', endDrag);
    dock.addEventListener('click', () => {
      if (suppressClick) return;
      if (dock.classList.contains('is-snapped')) activateDock();
      toggle();
      if (lastPointerType === 'touch' && !drawer.classList.contains('is-open')) startAutoSnapTimer();
    });
    const onViewportChange = () => {
      syncViewportInset();
      if (drag) return;
      applyDockPos();
      if (drawer.classList.contains('is-open')) positionDockForDrawer(true);
    };
    window.addEventListener('resize', onViewportChange);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onViewportChange);
      window.visualViewport.addEventListener('scroll', onViewportChange);
    }

    function positionDockForDrawer(opened) {
      if (!opened) {
        dock.classList.remove('is-under-drawer');
        applyDockPos();
        return;
      }
      const dw = drawer.offsetWidth || 448;
      const dockW = dockWidth();
      const area = visibleArea();
      const leftEdge = Math.max(area.left + 4, area.right - 14 - dw);
      if (leftEdge < dockW + 8) {
        dock.classList.add('is-under-drawer');
        return;
      }
      dock.classList.remove('is-under-drawer');
      const curX = parseFloat(dock.style.left) || 0;
      if (curX + dockW + 8 > leftEdge) {
        dock.style.left = Math.round(Math.max(4, leftEdge - dockW - 8)) + 'px';
      }
    }

    const IDLE_MS = 3500;
    let idleTimer = null;
    let autoSnapTimer = null;
    let lastPointerType = 'mouse';

    function clearAutoSnapTimer() {
      if (autoSnapTimer) { clearTimeout(autoSnapTimer); autoSnapTimer = null; }
    }
    // 激活：向内侧退一点安全距离，完全显示
    function activateDock() {
      if (drag) return;
      clearAutoSnapTimer();
      window.removeEventListener('mousemove', checkMouseLeave);
      dock.classList.add('is-active');
      dock.classList.remove('is-snapped', 'is-idle');
      applyDockPos();
      if (drawer.classList.contains('is-open')) positionDockForDrawer(true);
    }
    // 贴边半隐：贴到最近边缘，保留可点击
    function snapDock() {
      if (drag || drawer.classList.contains('is-open')) return;
      clearAutoSnapTimer();
      clearTimeout(idleTimer);
      window.removeEventListener('mousemove', checkMouseLeave);
      dock.classList.remove('is-active', 'is-idle');
      dock.classList.add('is-snapped');
      applyDockPos();
    }
    // 扩展安全区防抖：鼠标离开按钮 + 16px 后才重新贴边
    function checkMouseLeave(ev) {
      if (lastPointerType !== 'mouse' || drawer.classList.contains('is-open')) return;
      const rect = dock.getBoundingClientRect();
      if (ev.clientX < rect.left - SAFE_MARGIN || ev.clientX > rect.right + SAFE_MARGIN ||
          ev.clientY < rect.top - SAFE_MARGIN || ev.clientY > rect.bottom + SAFE_MARGIN) {
        snapDock();
      }
    }
    function startAutoSnapTimer() {
      clearAutoSnapTimer();
      autoSnapTimer = setTimeout(() => { autoSnapTimer = null; snapDock(); }, AUTO_SNAP_MS);
    }
    function wakeDock(ev) {
      if (drawer.classList.contains('is-open') || drag) return;
      clearTimeout(idleTimer);
      const side = dock.dataset.side || 'right';
      const x = ev && typeof ev.clientX === 'number' ? ev.clientX : -1;
      const nearEdge = x >= 0 && (side === 'right' ? x >= window.innerWidth - 48 : x <= 48);
      if (nearEdge) { snapDock(); return; }
      dock.classList.remove('is-idle');
      idleTimer = setTimeout(() => {
        if (!drawer.classList.contains('is-open') && !drag) dock.classList.add('is-idle');
      }, IDLE_MS);
    }
    dock.addEventListener('mouseenter', () => {
      if (lastPointerType === 'mouse') activateDock();
    });
    dock.addEventListener('mouseleave', () => {
      if (lastPointerType === 'mouse' && !drawer.classList.contains('is-open')) {
        window.addEventListener('mousemove', checkMouseLeave, { passive: true });
      }
    });
    ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown', 'scroll'].forEach(evt => {
      window.addEventListener(evt, e => {
        if (e && e.pointerType) lastPointerType = e.pointerType;
        else if (evt === 'touchstart') lastPointerType = 'touch';
        wakeDock(e);
      }, { passive: true });
    });

    function open() {
      clearTimeout(idleTimer);
      clearAutoSnapTimer();
      dock.classList.remove('is-idle', 'is-snapped');
      dock.classList.add('is-active');
      refresh();
      drawer.classList.add('is-open');
      positionDockForDrawer(true);
      if (activeTab === 'queue') ensureTitles(queueIds());
    }
    function close() {
      drawer.classList.remove('is-open');
      dock.classList.remove('is-active');
      positionDockForDrawer(false);
      wakeDock();
      if (lastPointerType === 'touch') startAutoSnapTimer();
    }
    function toggle() { drawer.classList.contains('is-open') ? close() : open(); }
    function openTab(key) {
      activeTab = TABS.some(t => t.key === key) ? key : 'filter';
      $$('[data-tab]').forEach(b => b.classList.toggle('is-active', b.getAttribute('data-tab') === activeTab));
      $$('[data-pane]').forEach(p => p.classList.toggle('is-active', p.getAttribute('data-pane') === activeTab));
      open();
    }

    /* ---- 过滤 ---- */
    function setRuleAction(action) {
      ruleAction = action === 'collapse' ? 'collapse' : 'hide';
      $$('[data-action]').forEach(b => {
        const on = b.getAttribute('data-action') === ruleAction;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function syncRuleFields(type) {
      const match = $('[data-r="match"]');
      const scope = $('[data-r="scope"]');
      const scopeWrap = $('[data-r-scope-wrap]');
      if (type === 'tag') { match.value = 'exact'; scopeWrap.hidden = false; scope.value = 'relationship'; }
      else if (type === 'fandom') { match.value = 'exact'; scopeWrap.hidden = false; scope.value = 'fandom'; }
      else if (type === 'author') { match.value = 'exact'; scopeWrap.hidden = true; scope.value = 'author'; }
      else if (type === 'work') { match.value = 'exact'; scopeWrap.hidden = true; scope.value = 'all'; }
      else { match.value = 'contains'; scopeWrap.hidden = false; scope.value = 'all'; }
    }

    function renderRules() {
      const st = getState();
      const q = C.normalizeText($('[data-r-filter]').value);
      const list = st.rules.filter(r => !q || C.normalizeText(r.value).includes(q));
      $('[data-r-count]').textContent = String(st.rules.length);
      $('[data-r-list]').innerHTML = list.map(r =>
        '<div class="ao3reader-rule" data-id="' + escapeAttr(r.id) + '">' +
          '<input type="checkbox" data-r-toggle ' + (r.enabled !== false ? 'checked' : '') + ' aria-label="启用规则">' +
          '<span class="ao3reader-pill">' + (TYPE_NAME[r.type] || r.type) + '</span>' +
          '<span class="ao3reader-rule-val" title="' + escapeAttr(r.value) + '">' + C.escapeHtml(r.value) + '</span>' +
          '<span class="ao3reader-pill">' + (MATCH_NAME[r.match] || '') + '</span>' +
          '<span class="ao3reader-pill">' + (ACTION_NAME[r.action] || '隐藏') + '</span>' +
          '<button type="button" class="ao3reader-icon-btn sm" data-r-del title="删除规则" aria-label="删除规则">×</button>' +
        '</div>'
      ).join('');
    }

    function renderAllow() {
      const st = getState();
      const ids = Object.keys(st.allowWorks || {});
      $('[data-allow-card]').hidden = !ids.length;
      $('[data-allow-count]').textContent = String(ids.length);
      $('[data-allow-list]').innerHTML = ids.map(id =>
        '<div class="ao3reader-rule" data-allow-id="' + escapeAttr(id) + '">' +
          '<span class="ao3reader-pill">作品</span>' +
          '<span class="ao3reader-rule-val">' + escapeAttr(id) + '</span>' +
          '<button type="button" class="ao3reader-icon-btn sm" data-allow-del title="移除例外" aria-label="移除例外">×</button>' +
        '</div>'
      ).join('');
    }

    function addRule(rule) {
      const st = getState();
      rule.id = C.uid();
      rule.enabled = true;
      rule.action = ruleAction;
      rule.createdAt = Date.now();
      const dup = st.rules.find(r => r.type === rule.type &&
        C.normalizeText(r.value) === C.normalizeText(rule.value) &&
        (r.scope || 'all') === (rule.scope || 'all'));
      if (dup) { toast('规则已存在'); return; }
      st.rules.unshift(rule);
      setState(st);
      renderRules();
    }

    $('[data-r="type"]').addEventListener('change', ev => syncRuleFields(ev.target.value));

    /* ---- 队列 ---- */
    function workUrl(id) {
      return C.siteOrigin() + '/works/' + id;
    }

    function laneCardHtml(id, entry, lane) {
      const idx = Q.LANES.indexOf(lane);
      const prev = Q.LANES[idx - 1];
      const next = Q.LANES[idx + 1];
      const metaParts = [entry.chapters, entry.updated].filter(Boolean);
      const title = Q.displayTitle(id, entry);
      return '<div class="ao3reader-qcard" data-qid="' + escapeAttr(id) + '">' +
        '<a class="ao3reader-qcard-title" href="' + escapeAttr(workUrl(id)) + '" title="' + escapeAttr(title) + '">' + C.escapeHtml(title) + '</a>' +
        (metaParts.length ? '<div class="ao3reader-qcard-meta">' + C.escapeHtml(metaParts.join(' ')) + '</div>' : '') +
        (entry.hasUpdate ? '<span class="ao3reader-qbadge" title="' + escapeAttr((entry.prevChapters ? '章节 ' + entry.prevChapters + ' → ' + entry.chapters : '') + ' ' + (entry.prevUpdated ? entry.prevUpdated + ' → ' + entry.updated : '')) + '">有更新</span>' : '') +
        '<div class="ao3reader-qcard-actions">' +
          (prev ? '<button type="button" class="ao3reader-icon-btn sm" data-q-move="' + prev + '" title="移到' + Q.LANE_LABEL[prev] + '" aria-label="移到' + Q.LANE_LABEL[prev] + '">‹</button>' : '') +
          (next ? '<button type="button" class="ao3reader-icon-btn sm" data-q-move="' + next + '" title="移到' + Q.LANE_LABEL[next] + '" aria-label="移到' + Q.LANE_LABEL[next] + '">›</button>' : '') +
          (lane === 'reading' ? '<button type="button" class="ao3reader-icon-btn sm" data-q-check title="检查更新" aria-label="检查更新">' + ICON.refresh + '</button>' : '') +
          '<button type="button" class="ao3reader-icon-btn sm" data-q-del title="移出队列" aria-label="移出队列">×</button>' +
        '</div>' +
      '</div>';
    }

    const pendingTitles = new Set();
    const META_RETRY_MS = 10 * 60 * 1000;
    function queueIds() {
      const st = getState();
      return Q.LANES.reduce((acc, lane) => acc.concat(Object.keys(st.queue[lane] || {})), []);
    }
    function cacheMeta(id, info) {
      const m = getMeta();
      if (info && Q.isTitleUsable(info.title)) {
        delete m.metaFail[id];
        m.titleCache[id] = {
          title: info.title,
          chapters: info.chapters || '',
          updated: info.updated || '',
          at: Date.now()
        };
      } else {
        m.metaFail[id] = Date.now();
      }
      setMeta(m);
    }
    function ensureTitles(ids) {
      if (typeof fetch !== 'function' || !ids.length) return;
      const st = getState();
      const meta = getMeta();
      let cached = false;
      for (const id of ids) {
        const entry = Q.entryOf(st.queue, id);
        if (!entry || Q.isTitleUsable(entry.title)) continue;
        const item = meta.titleCache && meta.titleCache[id];
        if (!item || !Q.isTitleUsable(item.title)) continue;
        entry.title = item.title;
        if (item.chapters && !entry.chapters) entry.chapters = item.chapters;
        if (item.updated && !entry.updated) entry.updated = item.updated;
        cached = true;
      }
      if (cached) setState(st);

      const now = Date.now();
      const need = ids.filter(id => {
        if (pendingTitles.has(id)) return false;
        const entry = Q.entryOf(getState().queue, id);
        if (!entry || Q.isTitleUsable(entry.title)) return false;
        const failAt = getMeta().metaFail && getMeta().metaFail[id];
        return !(failAt && now - failAt < META_RETRY_MS);
      });
      need.slice(0, 8).forEach(id => {
        pendingTitles.add(id);
        Q.fetchWithBackoff(workUrl(id), { credentials: 'include' })
          .then(res => res && res.ok ? res.text() : '')
          .then(html => html ? Q.parseWorkPage(html) : null)
          .then(info => {
            cacheMeta(id, info);
            if (!info || !Q.isTitleUsable(info.title)) return;
            const cur = getState();
            const entry = Q.entryOf(cur.queue, id);
            if (entry) {
              entry.title = info.title;
              if (info.chapters && !entry.chapters) entry.chapters = info.chapters;
              if (info.updated && !entry.updated) entry.updated = info.updated;
              setState(cur);
            }
          })
          .catch(() => cacheMeta(id, null))
          .then(() => { pendingTitles.delete(id); });
      });
    }

    function renderQueue() {
      const st = getState();
      const ctx = getContext();
      const curWrap = $('[data-queue-current]');
      const curInfo = Q.fromContext(ctx, st);
      curWrap.hidden = !curInfo;
      if (curInfo) {
        const lane = Q.getLane(st.queue, curInfo.id);
        curWrap.innerHTML = lane
          ? '<button type="button" class="ao3reader-btn is-active" disabled>已在' + Q.LANE_LABEL[lane] + '</button>'
          : '<button type="button" class="ao3reader-btn primary" data-q-cur="later">加入当前作品</button>';
      } else {
        curWrap.innerHTML = '';
      }
      Q.LANES.forEach(lane => {
        const entries = st.queue[lane] || {};
        const ids = Object.keys(entries).sort((a, b) => (entries[b].addedAt || 0) - (entries[a].addedAt || 0));
        $('[data-lane-count="' + lane + '"]').textContent = String(ids.length);
        $('[data-lane-list="' + lane + '"]').innerHTML = ids.map(id => laneCardHtml(id, entries[id], lane)).join('');
      });
    }

    let checkJob = null;
    async function runUpdateCheck(ids, cancellable) {
      if (checking) {
        if (cancellable && checkJob) checkJob.cancelled = true;
        else toast('正在检查追更，请稍候');
        return;
      }
      checking = true;
      const job = { cancelled: false, controller: null };
      checkJob = job;
      const btn = $('[data-check-all]');
      const showProgress = ids.length > 1;
      let changed = 0;
      let errors = 0;
      let done = 0;
      for (const id of ids) {
        if (job.cancelled) break;
        const st = getState();
        const entry = Q.entryOf(st.queue, id);
        if (!entry) continue;
        const controller = typeof AbortController === 'function' ? new AbortController() : null;
        job.controller = controller;
        const res = await Q.checkUpdate(id, entry, controller && controller.signal);
        done++;
        if (job.cancelled) break;
        if (res.cooldown) {
          job.cancelled = true;
          job.cooldown = true;
          toast('AO3 请求过频，请稍后再试');
          break;
        }
        if (res.error) { errors++; }
        else {
          const cur = getState();
          const curEntry = Q.entryOf(cur.queue, id);
          if (curEntry) {
            curEntry.chapters = res.chapters;
            curEntry.updated = res.updated;
            curEntry.checkAt = res.checkAt;
            curEntry.hasUpdate = res.changed;
            if (res.changed) {
              curEntry.prevChapters = res.prevChapters;
              curEntry.prevUpdated = res.prevUpdated;
              changed++;
            }
            setState(cur);
          }
        }
        if (showProgress) btn.textContent = done + '/' + ids.length;
        if (done < ids.length) await new Promise(r => setTimeout(r, 200));
      }
      if (job.controller) { try { job.controller.abort(); } catch (e) {} }
      checking = false;
      checkJob = null;
      btn.textContent = '检查追更';
      if (!job.cancelled) toast(errors ? '检查完成，' + changed + ' 部有更新，' + errors + ' 部失败' : '检查完成，' + changed + ' 部有更新');
    }

    let dlController = null;
    async function runDownload(id) {
      const fmt = $('[data-dl-format]').value;
      const status = $('[data-dl-status]');
      const btn = $('[data-dl-go]');
      if (!id && !dlController) { status.textContent = '请输入有效作品 ID 或链接'; return; }
      if (dlController) { dlController.abort(); return; }
      dlController = new AbortController();
      btn.textContent = '取消';
      status.textContent = '正在准备完整文档';
      try {
        const res = await D.download(id, fmt, {
          signal: dlController.signal,
          onProgress: p => {
            if (p && p.total) status.textContent = '正在抓取 ' + p.current + '/' + p.total + ' 章';
          }
        });
        status.textContent = res && res.full
          ? (res.partial ? '已生成当前页 ' + res.chapters + ' 章 ' + fmt.toUpperCase()
            : (res.chapters ? '已生成完整 ' + res.chapters + ' 章 ' : '已下载完整 ') + fmt.toUpperCase())
          : (res && res.local ? '已生成 ' + fmt.toUpperCase() : '已开始下载 ' + id);
      } catch (e) {
        status.textContent = e && e.name === 'AbortError' ? '已取消下载'
          : (e && e.message ? e.message : '下载失败，请打开作品页重试');
      } finally {
        dlController = null;
        btn.textContent = '下载';
      }
    }

    /* ---- 事件 delegates ---- */
    drawer.addEventListener('click', ev => {
      const tab = ev.target.closest('[data-tab]');
      if (tab) { openTab(tab.getAttribute('data-tab')); return; }
      if (ev.target.closest('[data-close]')) { close(); return; }
      if (ev.target.closest('[data-reveal]')) {
        const st = getState();
        st.settings.revealBlocked = !st.settings.revealBlocked;
        setState(st);
        return;
      }

      /* 当前页一键屏蔽 */
      const quick = ev.target.closest('[data-quick]');
      if (quick) {
        const ctx = getContext();
        const kind = quick.getAttribute('data-quick');
        if (kind === 'work' && ctx.workId) {
          addRule({ type: 'work', value: ctx.workId, match: 'exact', scope: 'all' });
        } else if (kind === 'cp' && ctx.cp) {
          addRule({ type: 'tag', value: ctx.cp, match: 'exact', scope: 'relationship', cpCompact: true });
        } else if (kind === 'author' && ctx.author) {
          addRule({ type: 'author', value: ctx.author, match: /^(anonymous|匿名)$/i.test(ctx.author) ? 'exact' : 'contains', scope: 'author' });
        } else if (kind === 'fandom' && ctx.fandom) {
          addRule({ type: 'fandom', value: ctx.fandom, match: 'exact', scope: 'fandom' });
        }
        return;
      }

      if (ev.target.closest('[data-r-variant]')) {
        const btn = $('[data-r-variant]');
        const on = !btn.classList.contains('is-active');
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        return;
      }
      const actionBtn = ev.target.closest('[data-action]');
      if (actionBtn) { setRuleAction(actionBtn.getAttribute('data-action')); return; }

      if (ev.target.closest('[data-r-add]')) {
        const type = $('[data-r="type"]').value;
        const match = type === 'work' ? 'exact' : $('[data-r="match"]').value;
        const scope = type === 'work' ? 'all' : type === 'author' ? 'author' : $('[data-r="scope"]').value;
        const raw = $('[data-r="value"]').value.trim();
        if (!raw) { toast('请输入规则内容'); return; }
        if (type === 'work' && !C.parseWorkId(raw)) { toast('作品规则请填数字 ID 或链接'); return; }
        if (match === 'regex') {
          try { new RegExp(raw, 'iu'); } catch (e) { toast('正则无效'); return; }
        }
        addRule({
          type: type, value: type === 'work' ? C.parseWorkId(raw) : raw,
          match: match, scope: scope, cpCompact: $('[data-r-variant]').classList.contains('is-active')
        });
        $('[data-r="value"]').value = '';
        return;
      }
      if (ev.target.closest('[data-r-clear]')) {
        const st = getState();
        if (!st.rules.length || !confirm('清空全部 ' + st.rules.length + ' 条屏蔽规则？此操作不可撤销。')) return;
        st.rules = [];
        setState(st);
        return;
      }
      const rDel = ev.target.closest('[data-r-del]');
      if (rDel) {
        const st = getState();
        const id = rDel.closest('[data-id]').getAttribute('data-id');
        st.rules = st.rules.filter(r => r.id !== id);
        setState(st);
        return;
      }
      const allowDel = ev.target.closest('[data-allow-del]');
      if (allowDel) {
        const st = getState();
        delete st.allowWorks[allowDel.closest('[data-allow-id]').getAttribute('data-allow-id')];
        setState(st);
        return;
      }
      if (ev.target.closest('[data-allow-clear]')) {
        const st = getState();
        st.allowWorks = {};
        setState(st);
        return;
      }

      /* 队列 */
      const qCur = ev.target.closest('[data-q-cur]');
      if (qCur) {
        const lane = qCur.getAttribute('data-q-cur') || 'later';
        const info = Q.fromContext(getContext(), getState());
        if (info) {
          setState(Q.put(getState(), lane, info));
          toast('已加入' + Q.LANE_LABEL[lane]);
        }
        return;
      }
      if (ev.target.closest('[data-q-add]')) {
        const id = C.parseWorkId($('[data-q-id]').value);
        if (!id) { toast('请输入有效作品 ID'); return; }
        const ctx = getContext();
        setState(Q.put(getState(), 'later', { id: id, title: ctx.workId === id ? ctx.title : '' }));
        $('[data-q-id]').value = '';
        ensureTitles([id]);
        return;
      }
      const qMove = ev.target.closest('[data-q-move]');
      if (qMove) {
        const id = qMove.closest('[data-qid]').getAttribute('data-qid');
        setState(Q.move(getState(), id, qMove.getAttribute('data-q-move')));
        return;
      }
      const qDel = ev.target.closest('[data-q-del]');
      if (qDel) {
        setState(Q.remove(getState(), qDel.closest('[data-qid]').getAttribute('data-qid')));
        return;
      }
      const qCheck = ev.target.closest('[data-q-check]');
      if (qCheck) {
        runUpdateCheck([qCheck.closest('[data-qid]').getAttribute('data-qid')]);
        return;
      }
      if (ev.target.closest('[data-check-all]')) {
        const ids = Object.keys(getState().queue.reading || {});
        if (!ids.length) { toast('正在读队列为空'); return; }
        runUpdateCheck(ids.slice(0, 20), true);
        return;
      }
      if (ev.target.closest('[data-sync-mfl]')) { syncAo3('marked_for_later', true); return; }

      /* 搜索 */
      const sMode = ev.target.closest('[data-s-mode]');
      if (sMode) {
        searchCfg.mode = sMode.getAttribute('data-s-mode');
        $$('[data-s-mode]').forEach(b => b.classList.toggle('is-active', b === sMode));
        $$('[data-s-pane]').forEach(p => { p.hidden = p.getAttribute('data-s-pane') !== searchCfg.mode; });
        updateSearchUrl();
        return;
      }
      const sortBtn = ev.target.closest('[data-sort]');
      if (sortBtn) {
        searchCfg.sort = sortBtn.getAttribute('data-sort');
        $$('[data-sort]').forEach(b => b.classList.toggle('is-active', b === sortBtn));
        updateSearchUrl();
        return;
      }
      const dirBtn = ev.target.closest('[data-dir]');
      if (dirBtn) {
        searchCfg.direction = dirBtn.getAttribute('data-dir');
        $$('[data-dir]').forEach(b => b.classList.toggle('is-active', b === dirBtn));
        updateSearchUrl();
        return;
      }
      const chip = ev.target.closest('[data-chip]');
      if (chip) {
        $('[data-s="tag"]').value = chip.getAttribute('data-chip');
        updateSearchUrl();
        return;
      }
      if (ev.target.closest('[data-s-copy]')) {
        const url = $('[data-s-url]').value;
        if (!url) { toast('暂无可复制的链接'); return; }
        const copied = () => toast('链接已复制');
        const fallback = () => {
          const ta = document.createElement('textarea');
          ta.value = url;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;left:-9999px;top:0';
          document.body.appendChild(ta);
          ta.select();
          let ok = false;
          try { ok = document.execCommand('copy'); } catch (e) {}
          ta.remove();
          toast(ok ? '链接已复制' : '复制失败，请手动选中链接');
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(copied, fallback);
        } else fallback();
        return;
      }
      if (ev.target.closest('[data-s-go]')) {
        const url = $('[data-s-url]').value;
        if (url) {
          const st = getState();
          st.settings.searchConfig = collectSearchCfg();
          setState(st);
          onOpenUrl(url);
        }
        return;
      }

      /* 排版 */
      const theme = ev.target.closest('[data-theme]');
      if (theme) { setReading({ theme: theme.getAttribute('data-theme') }); return; }
      if (ev.target.closest('[data-read-reset]')) {
        setReading(C.DEFAULT_READING);
        renderReading();
        return;
      }

      /* 下载 */
      if (ev.target.closest('[data-dl-go]') || ev.target.closest('[data-dl-current-go]')) {
        const id = ev.target.closest('[data-dl-current-go]')
          ? (getContext().workId || C.parseWorkId($('[data-dl-id]').value))
          : C.parseWorkId($('[data-dl-id]').value);
        runDownload(id);
        return;
      }

      /* 同步与备份 */
      const sync = ev.target.closest('[data-sync]');
      if (sync) { syncAo3(sync.getAttribute('data-sync'), false); return; }
      if (ev.target.closest('[data-export]')) {
        const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'ao3reader-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        $('[data-prefs-status]').textContent = '已导出备份';
        return;
      }
      if (ev.target.closest('[data-import]')) { $('[data-import-file]').click(); return; }
      if (ev.target.closest('[data-reset]')) {
        if (!confirm('重置全部规则、队列、已读与排版数据？此操作不可撤销。')) return;
        setState(C.normalizeState(null));
        refresh();
        $('[data-prefs-status]').textContent = '已重置全部数据';
      }
    });

    drawer.addEventListener('input', ev => {
      if (ev.target.hasAttribute('data-on')) {
        ev.target.closest('.ao3reader-cond').classList.toggle('is-on', ev.target.checked);
        updateSearchUrl();
        return;
      }
      if (ev.target.matches('[data-s], [data-f]')) updateSearchUrl();
      if (ev.target.hasAttribute('data-r-filter')) renderRules();
      const rk = ev.target.getAttribute('data-read');
      if (rk && ev.target.type === 'range') {
        const patch = {};
        patch[rk] = parseFloat(ev.target.value);
        setReading(patch);
      }
    });

    drawer.addEventListener('change', ev => {
      const k = ev.target.getAttribute('data-k');
      if (k) {
        const st = getState();
        st.settings[k] = ev.target.checked;
        setState(st);
        return;
      }
      const rk = ev.target.getAttribute('data-read');
      if (rk && (ev.target.type === 'checkbox' || ev.target.tagName === 'SELECT')) {
        const patch = {};
        patch[rk] = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value;
        setReading(patch);
        return;
      }
      if (ev.target.hasAttribute('data-r-toggle')) {
        const st = getState();
        const id = ev.target.closest('[data-id]').getAttribute('data-id');
        const r = st.rules.find(x => x.id === id);
        if (r) r.enabled = ev.target.checked;
        setState(st);
        return;
      }
      if (ev.target.hasAttribute('data-s') || ev.target.hasAttribute('data-f')) {
        updateSearchUrl();
        const st = getState();
        st.settings.searchConfig = collectSearchCfg();
        setState(st);
        return;
      }
      if (ev.target.hasAttribute('data-on')) {
        const st = getState();
        st.settings.searchConfig = collectSearchCfg();
        setState(st);
      }
    });

    $('[data-import-file]').addEventListener('change', ev => {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || typeof parsed !== 'object') throw new Error('文件格式不正确');
          setState(C.normalizeState(parsed));
          refresh();
          $('[data-prefs-status]').textContent = '导入成功';
        } catch (e) {
          $('[data-prefs-status]').textContent = '导入失败';
        }
      };
      reader.readAsText(file);
      ev.target.value = '';
    });

    /* ---- 搜索构造 ---- */
    function collectSearchCfg() {
      searchCfg.mode = drawer.querySelector('[data-s-mode].is-active').getAttribute('data-s-mode');
      searchCfg.tag = $('[data-s="tag"]').value.trim();
      searchCfg.cp = $('[data-s="cp"]').value.trim();
      searchCfg.cpField = $('[data-s="cpField"]').value;
      searchCfg.cpJoin = $('[data-s="cpJoin"]').value;
      searchCfg.sort = (drawer.querySelector('[data-sort].is-active') || {}).getAttribute
        ? drawer.querySelector('[data-sort].is-active').getAttribute('data-sort') : 'kudos';
      searchCfg.direction = (drawer.querySelector('[data-dir].is-active') || {}).getAttribute
        ? drawer.querySelector('[data-dir].is-active').getAttribute('data-dir') : 'desc';
      searchCfg.conditions = {};
      searchCfg.filters = {};
      $$('[data-on]').forEach(cb => {
        const key = cb.getAttribute('data-on');
        const on = cb.checked;
        searchCfg.conditions[key] = on;
        if (!on) return;
        cb.closest('.ao3reader-cond').querySelectorAll('[data-f]').forEach(input => {
          searchCfg.filters[input.getAttribute('data-f')] = input.type === 'checkbox'
            ? (input.checked ? input.value : '') : input.value.trim();
        });
      });
      return searchCfg;
    }

    function updateSearchUrl() {
      collectSearchCfg();
      $('[data-s-url]').value = C.buildSearchUrl(searchCfg);
    }

    function restoreSearchCfg() {
      const cfg = Object.assign({
        mode: 'tag', tag: '', cp: '', cpField: 'relationship_names', cpJoin: 'AND',
        sort: 'kudos', direction: 'desc', conditions: {}, filters: {}
      }, searchCfg);
      searchCfg = cfg;
      $$('[data-s-mode]').forEach(b => b.classList.toggle('is-active', b.getAttribute('data-s-mode') === cfg.mode));
      $$('[data-s-pane]').forEach(p => { p.hidden = p.getAttribute('data-s-pane') !== cfg.mode; });
      const sortBtn = drawer.querySelector('.ao3reader-sort-btn[data-sort="' + cfg.sort + '"]');
      $$('[data-sort]').forEach(b => b.classList.toggle('is-active', b === sortBtn));
      const dirBtn = drawer.querySelector('[data-dir="' + cfg.direction + '"]');
      $$('[data-dir]').forEach(b => b.classList.toggle('is-active', b === dirBtn));
      $('[data-s="tag"]').value = cfg.tag || '';
      $('[data-s="cp"]').value = cfg.cp || '';
      $('[data-s="cpField"]').value = cfg.cpField || 'relationship_names';
      $('[data-s="cpJoin"]').value = cfg.cpJoin || 'AND';
      $$('[data-on]').forEach(cb => {
        cb.checked = !!cfg.conditions[cb.getAttribute('data-on')];
        cb.closest('.ao3reader-cond').classList.toggle('is-on', cb.checked);
      });
      $$('[data-f]').forEach(input => {
        const v = (cfg.filters || {})[input.getAttribute('data-f')];
        if (input.type === 'checkbox') input.checked = !!v;
        else input.value = v == null ? '' : v;
      });
      updateSearchUrl();
    }

    /* ---- 排版 ---- */
    function setReading(patch) {
      const st = getState();
      st.reading = Object.assign({}, C.getReading(st), patch);
      setState(st);
      R.apply(st.reading);
      renderReadingLabels(st.reading);
    }

    function renderReadingLabels(r) {
      const labels = {
        fontSize: r.fontSize + ' px',
        lineHeight: Number(r.lineHeight).toFixed(1),
        paragraphGap: Number(r.paragraphGap).toFixed(1) + ' em',
        letterSpacing: Number(r.letterSpacing).toFixed(2) + ' em',
        indent: Number(r.indent).toFixed(1) + ' em',
        maxWidth: r.maxWidth + ' px'
      };
      Object.keys(labels).forEach(k => {
        const el = drawer.querySelector('[data-val="' + k + '"]');
        if (el) el.textContent = labels[k];
      });
      $$('[data-theme]').forEach(b => b.classList.toggle('is-active', b.getAttribute('data-theme') === r.theme));
    }

    function renderReading() {
      const r = C.getReading(getState());
      $$('[data-read]').forEach(el => {
        const key = el.getAttribute('data-read');
        if (el.type === 'checkbox') el.checked = !!r[key];
        else el.value = r[key];
      });
      renderReadingLabels(r);
    }

    /* ---- 同步 ---- */
    async function syncAo3(section, toQueue) {
      const st = getState();
      const username = $('[data-ao3-user]').value.trim() || st.settings.ao3Username;
      const status = $('[data-prefs-status]');
      if (!username) { toast('请先填写 AO3 用户名'); openTab('prefs'); return; }
      st.settings.ao3Username = username;
      setState(st);
      const target = section === 'readings' ? 'readWorks' : 'bookmarkedWorks';
      let added = 0;
      status.textContent = '同步中';
      if (toQueue) toast('正在同步 AO3 稍后再读');
      try {
        for (let page = 1; page <= 20; page++) {
          const url = C.siteOrigin() + '/users/' + encodeURIComponent(username) + '/' + section + '?page=' + page;
          const res = await fetch(url, { credentials: 'include' });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
          const nodes = Array.from(doc.querySelectorAll('h4.heading'));
          if (!nodes.length) break;
          const cur = getState();
          for (const h of nodes) {
            const a = h.querySelector('a[href*="/works/"]');
            const id = a ? C.parseWorkId(a.getAttribute('href') || '') : '';
            if (!id) continue;
            const title = a.textContent.replace(/\s+/g, ' ').trim();
            if (toQueue && section === 'marked_for_later') {
              if (!cur.queue.later[id]) { cur.queue.later[id] = { id: id, title: title, addedAt: Date.now() }; added++; }
            } else if (!cur[target][id]) {
              cur[target][id] = Date.now();
              added++;
            }
          }
          setState(cur);
          if (nodes.length < 10) break;
          await new Promise(r => setTimeout(r, 300));
        }
        status.textContent = '新增 ' + added + ' 篇';
        if (toQueue) toast('同步完成，新增 ' + added + ' 篇');
      } catch (e) {
        status.textContent = '同步失败';
        if (toQueue) toast('同步失败，请检查用户名与网络');
      }
    }

    /* ---- 刷新 ---- */
    function refresh() {
      const st = getState();
      const counts = getCounts();
      const ctx = getContext();

      $$('[data-k]').forEach(cb => { cb.checked = !!st.settings[cb.getAttribute('data-k')]; });
      $('[data-ao3-user]').value = st.settings.ao3Username || '';

      const quick = [];
      if (ctx.workId) quick.push(['work', '此作品']);
      if (ctx.cp) quick.push(['cp', '此 CP']);
      if (ctx.author) quick.push(['author', '此作者']);
      if (ctx.fandom) quick.push(['fandom', '此 Fandom']);
      const quickRow = $('[data-quick-row]');
      quickRow.hidden = !quick.length;
      $('[data-quick-card]').hidden = !quick.length;
      quickRow.innerHTML = quick.map(([k, label]) =>
        '<button type="button" class="ao3reader-btn sm" data-quick="' + k + '" title="屏蔽' + label + '">' + ICON.mute + label + '</button>'
      ).join('');

      $('[data-dl-id]').value = ctx.workId || $('[data-dl-id]').value || '';
      const dlCur = $('[data-dl-current]');
      dlCur.hidden = !ctx.workId;
      dlCur.innerHTML = ctx.workId ? '<button type="button" class="ao3reader-btn primary" data-dl-current-go>下载当前作品</button>' : '';

      renderRules();
      renderAllow();
      renderQueue();
      renderReading();
      setBadge(counts);
      applyDockPos();

      const rels = [];
      document.querySelectorAll('ul.tags.commas li.relationships a.tag').forEach(a => {
        const t = a.textContent.trim();
        if (t && rels.indexOf(t) === -1) rels.push(t);
      });
      $('[data-s-chips]').innerHTML = rels.slice(0, 10).map(t =>
        '<button type="button" class="ao3reader-chip" data-chip="' + escapeAttr(t) + '">' + C.escapeHtml(t) + '</button>'
      ).join('');

      if (!searchCfg.tag && ctx.cp) {
        searchCfg.tag = ctx.cp;
        $('[data-s="tag"]').value = ctx.cp;
      }
      updateSearchUrl();
    }

    syncRuleFields('tag');
    restoreSearchCfg();
    R.apply(C.getReading(getState()));
    syncViewportInset();
    snapDock();

    return { open, close, toggle, openTab, refresh, reposition: applyDockPos, setBadge, toast, dock, drawer };
  }

  root.AO3CRSidebar = { create, TABS };
})(typeof window !== 'undefined' ? window : globalThis);


  /* ---- tampermonkey adapter ---- */
/* ao3reader - 油猴环境适配层 */
(function (root) {
  'use strict';
  const C = root.AO3CR;
  const KEY = C.STORAGE_KEY;

  function readRaw() {
    if (typeof GM_getValue === 'function') {
      try {
        const v = GM_getValue(KEY, null);
        if (v) return typeof v === 'string' ? JSON.parse(v) : v;
      } catch (e) {}
    }
    try {
      const v = root.localStorage.getItem(KEY);
      if (v) return JSON.parse(v);
    } catch (e) {}
    return null;
  }

  function writeRaw(state) {
    const s = C.normalizeState(state);
    const str = JSON.stringify(s);
    if (typeof GM_setValue === 'function') {
      try { GM_setValue(KEY, str); } catch (e) {}
    }
    try { root.localStorage.setItem(KEY, str); } catch (e) {}
  }

  function readMetaRaw() {
    if (typeof GM_getValue === 'function') {
      try {
        const v = GM_getValue(C.META_CACHE_KEY, null);
        if (v) return typeof v === 'string' ? JSON.parse(v) : v;
      } catch (e) {}
    }
    try {
      const v = root.localStorage.getItem(C.META_CACHE_KEY);
      if (v) return JSON.parse(v);
    } catch (e) {}
    return null;
  }

  function writeMetaRaw(meta) {
    const s = C.normalizeMeta(meta);
    const str = JSON.stringify(s);
    if (typeof GM_setValue === 'function') {
      try { GM_setValue(C.META_CACHE_KEY, str); } catch (e) {}
    }
    try { root.localStorage.setItem(C.META_CACHE_KEY, str); } catch (e) {}
  }

  function migrateMeta() {
    const raw = readRaw();
    if (!raw || typeof raw !== 'object') return;
    const hasTitles = raw.titleCache && Object.keys(raw.titleCache).length;
    const hasFails = raw.metaFail && Object.keys(raw.metaFail).length;
    if (!hasTitles && !hasFails) return;
    const old = readMetaRaw() || {};
    writeMetaRaw({
      titleCache: Object.assign({}, old.titleCache || {}, raw.titleCache || {}),
      metaFail: Object.assign({}, old.metaFail || {}, raw.metaFail || {})
    });
    delete raw.titleCache;
    delete raw.metaFail;
    writeRaw(raw);
  }
  migrateMeta();

  const Store = { get: () => C.normalizeState(readRaw()), set: writeRaw };
  root.AO3CRUserStorage = Store;

  C.loadState = () => Promise.resolve(Store.get());
  C.saveState = s => {
    Store.set(s);
    return Promise.resolve();
  };
  C.loadMetaCache = () => Promise.resolve(C.normalizeMeta(readMetaRaw()));
  C.saveMetaCache = m => {
    writeMetaRaw(m);
    return Promise.resolve(C.normalizeMeta(m));
  };

  if (typeof GM_addStyle === 'function') {
    try { GM_addStyle(USERSCRIPT_CSS); } catch (e) {}
  } else {
    const st = document.createElement('style');
    st.textContent = USERSCRIPT_CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  function openTab(tab) {
    root.dispatchEvent(new CustomEvent('ao3cr-sidebar-open', { detail: { tab: tab } }));
  }

  if (typeof GM_registerMenuCommand === 'function') {
    try {
      GM_registerMenuCommand('ao3reader 过滤', () => openTab('filter'));
      GM_registerMenuCommand('ao3reader 队列', () => openTab('queue'));
      GM_registerMenuCommand('ao3reader 搜索', () => openTab('search'));
      GM_registerMenuCommand('ao3reader 临时显示被隐藏', () => {
        const st = Store.get();
        st.settings.revealBlocked = !st.settings.revealBlocked;
        Store.set(st);
        root.dispatchEvent(new CustomEvent('ao3cr-state-changed', { detail: st }));
      });
    } catch (e) {}
  }
})(window);


  /* ---- content ---- */
/* ao3reader - 主逻辑 */
(function () {
  'use strict';

  const C = window.AO3CR;
  const B = window.AO3CRBlurb;
  const Q = window.AO3CRQueue;
  const IL = window.AO3CRInlineList;
  const BLURB_SELECTOR = 'li.work.blurb, li.bookmark.blurb';
  const workCache = new WeakMap();
  const filterCache = new WeakMap();
  let state = C.normalizeState(null);
  let metaCache = C.normalizeMeta(null);
  let sidebar = null;
  let inlineBar = null;
  let saveTimer = null;
  let metaTimer = null;
  let scanTimer = null;
  let lastMetaCleanup = 0;
  let lastLocalWrite = '';
  let counts = { total: 0, rule: 0, read: 0, bookmarked: 0, hidden: 0, collapsed: 0 };

  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      lastLocalWrite = JSON.stringify(C.normalizeState(state));
      C.saveState(state);
    }, 100);
  }

  function persistMeta() {
    clearTimeout(metaTimer);
    metaTimer = setTimeout(() => C.saveMetaCache(metaCache), 150);
  }

  function setMeta(next) {
    metaCache = C.normalizeMeta(next);
    persistMeta();
  }

  function setState(next) {
    state = C.normalizeState(next);
    const incoming = next && typeof next === 'object' ? next : {};
    let merged = false;
    if (incoming.titleCache && Object.keys(incoming.titleCache).length) {
      metaCache.titleCache = Object.assign({}, metaCache.titleCache, incoming.titleCache);
      merged = true;
    }
    if (incoming.metaFail && Object.keys(incoming.metaFail).length) {
      metaCache.metaFail = Object.assign({}, metaCache.metaFail, incoming.metaFail);
      merged = true;
    }
    if (merged) { metaCache = C.normalizeMeta(metaCache); persistMeta(); }
    state.titleCache = {};
    state.metaFail = {};
    window.AO3CRReading.apply(C.getReading(state));
    applyFilters();
    persist();
    if (sidebar) sidebar.refresh();
  }

  function getBlurbs() {
    return Array.from(document.querySelectorAll(BLURB_SELECTOR));
  }

  function getWork(el) {
    let work = workCache.get(el);
    if (!work) {
      work = B.parseBlurb(el);
      if (work) workCache.set(el, work);
    }
    return work;
  }

  function detectCurrentCp() {
    const path = location.pathname || '';
    const m = path.match(/\/tags\/([^/]+)\/works/);
    if (m) return decodeURIComponent(m[1]);
    const params = new URLSearchParams(location.search || '');
    if (params.get('tag_id')) return params.get('tag_id');
    const rel = document.querySelector('ul.tags.commas li.relationships a.tag');
    return rel ? rel.textContent.trim() : '';
  }

  function detectCurrentFandom() {
    const f = document.querySelector('ul.tags.commas li.fandoms a.tag');
    if (f) return f.textContent.trim();
    const m = (location.pathname || '').match(/\/tags\/([^/]+)\/works/);
    const pathTag = m ? decodeURIComponent(m[1]) : '';
    const tags = Array.from(document.querySelectorAll('ul.tags.commas li.fandoms a.tag')).map(a => a.textContent.trim());
    return pathTag && tags.indexOf(pathTag) !== -1 ? pathTag : '';
  }

  function getContext() {
    const m = (location.pathname || '').match(/\/works\/(\d+)/);
    const workId = m ? m[1] : '';
    const titleEl = document.querySelector('h2.title, h4.heading a[href*="/works/"]');
    const title = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : '';
    const authorEl = document.querySelector('h4.heading a[rel="author"], p.author a[rel="author"]');
    const heading = document.querySelector('h4.heading');
    const anon = heading && /\(?Anonymous\)?/i.test(heading.textContent);
    const author = authorEl ? authorEl.textContent.trim() : (anon ? 'Anonymous' : '');
    return {
      workId: workId,
      title: title,
      cp: detectCurrentCp(),
      fandom: detectCurrentFandom(),
      author: author
    };
  }

  function ensureCollapseBar(li, work, reason, rule) {
    const old = li.querySelector(':scope > .ao3cr-collapsed-bar');
    if (old) old.remove();
    const label = reason === 'rule' ? ((rule && rule.value) || '已过滤') :
      reason === 'read' ? '已读' : '已收藏';
    const bar = document.createElement('div');
    bar.className = 'ao3cr-collapsed-bar';
    bar.setAttribute('role', 'group');
    bar.innerHTML =
      '<span class="ao3cr-collapsed-label" title="' + C.escapeHtml(label) + '">' + C.escapeHtml(label) + '</span>' +
      '<span class="ao3cr-collapsed-title" title="' + C.escapeHtml(work.title) + '">' + C.escapeHtml(work.title) + '</span>' +
      '<button type="button" class="ao3cr-reveal-one" data-ao3cr-reveal-one="' + C.escapeHtml(work.id) + '">仍然显示</button>';
    li.insertBefore(bar, li.firstChild);
  }

  function ensureRevealButton(li, work) {
    const old = li.querySelector(':scope > .ao3cr-reveal-one');
    if (old) old.remove();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ao3cr-reveal-one';
    btn.setAttribute('data-ao3cr-reveal-one', work.id);
    btn.textContent = '仍然显示';
    li.appendChild(btn);
  }

  function applyFilters(force) {
    const s = state.settings;
    counts = { total: 0, rule: 0, read: 0, bookmarked: 0, hidden: 0, collapsed: 0 };

    getBlurbs().forEach(li => {
      const work = getWork(li);
      if (!work) return;
      counts.total++;

      let reason = '';
      let rule = null;
      if (s.enabled) {
        rule = C.findBlockingRule(work, state.rules, s, state.allowWorks);
        if (rule) reason = 'rule';
        else if (s.hideRead && state.readWorks[work.id]) reason = 'read';
        else if (s.hideBookmarked && state.bookmarkedWorks[work.id]) reason = 'bookmarked';
      }
      const listHidden = !!(inlineBar && !inlineBar.matches(work));
      const revealed = !!(reason && s.revealBlocked);
      const collapsed = !!(reason && rule && rule.action === 'collapse' && !s.revealBlocked && !listHidden);
      if (reason) {
        counts[reason]++;
        if (collapsed) counts.collapsed++;
        else counts.hidden++;
      }
      const key = [s.enabled ? 1 : 0, reason, rule ? rule.id : '', listHidden ? 1 : 0, revealed ? 1 : 0, collapsed ? 1 : 0].join('|');
      if (!force && filterCache.get(li) === key) return;
      filterCache.set(li, key);

      const reasonText = reason === 'rule' ? '规则屏蔽' : reason === 'read' ? '已读' : reason === 'bookmarked' ? '已收藏' : '';
      li.setAttribute('data-ao3cr-reason', reasonText);
      li.setAttribute('data-ao3cr-id', work.id);

      const collapsedBar = li.querySelector(':scope > .ao3cr-collapsed-bar');
      const revealBtn = li.querySelector(':scope > .ao3cr-reveal-one');
      if (collapsedBar) collapsedBar.remove();
      if (revealBtn) revealBtn.remove();
      li.classList.remove('ao3cr-collapsed', 'ao3cr-revealed');

      if (listHidden) {
        li.style.display = 'none';
      } else if (revealed) {
        li.classList.add('ao3cr-revealed');
        li.style.display = '';
        ensureRevealButton(li, work);
      } else if (collapsed) {
        li.classList.add('ao3cr-collapsed');
        li.style.display = '';
        ensureCollapseBar(li, work, reason, rule);
      } else {
        li.style.display = reason ? 'none' : '';
      }
    });

    if (sidebar) sidebar.setBadge(counts);
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      if (inlineBar) inlineBar.refreshAllButton();
      applyFilters();
    }, 120);
  }

  function init() {
    if (document.getElementById('ao3cr-dock')) return;
    sidebar = window.AO3CRSidebar.create({
      getState: () => state,
      setState: setState,
      getMeta: () => metaCache,
      setMeta: setMeta,
      getCounts: () => counts,
      getContext: getContext,
      onOpenUrl: url => { location.href = url; }
    });

    inlineBar = IL.create({
      getWork: getWork,
      onQuery: () => applyFilters(true),
      onOrder: () => {}
    });

    document.addEventListener('click', function (ev) {
      if (!ev.target || typeof ev.target.closest !== 'function') return;
      const revealOne = ev.target.closest('[data-ao3cr-reveal-one]');
      if (revealOne) {
        const id = revealOne.getAttribute('data-ao3cr-reveal-one');
        if (id) {
          const st = C.normalizeState(state);
          st.allowWorks[id] = Date.now();
          setState(st);
        }
        return;
      }
      if (!state.settings.enabled || !state.settings.autoMarkRead) return;
      const a = ev.target.closest('h4.heading a[href*="/works/"]');
      if (!a || a.getAttribute('rel') === 'author') return;
      const id = C.parseWorkId(a.getAttribute('href') || '');
      if (!id) return;
      let changed = false;
      if (!state.readWorks[id]) {
        state.readWorks[id] = Date.now();
        changed = true;
      }
      if (Q.getLane(state.queue, id) === 'reading') {
        state.queue.reading[id].hasUpdate = false;
        state = Q.put(state, 'done', { id: id, title: state.queue.reading[id].title });
        changed = true;
      }
      if (changed) { applyFilters(); persist(); if (sidebar) sidebar.refresh(); }
    }, true);

    document.addEventListener('keydown', function (ev) {
      const tag = (ev.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || ev.target.isContentEditable) return;
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (ev.key === 'k' || ev.key === 'K') {
        ev.preventDefault();
        sidebar.toggle();
      }
      if (ev.key === 'Escape') sidebar.close();
    });

    window.addEventListener('ao3cr-state-changed', ev => setState(ev.detail));
    window.addEventListener('ao3cr-sidebar-open', ev => sidebar.openTab((ev.detail && ev.detail.tab) || 'filter'));

    if (typeof chrome !== 'undefined' && chrome.runtime) {
      if (chrome.runtime.onMessage) {
        chrome.runtime.onMessage.addListener((msg, sender, respond) => {
          if (msg && msg.type === 'ao3cr-open-sidebar') sidebar.openTab(msg.tab || 'filter');
          else if (msg && msg.type === 'ao3cr-reload') C.loadState().then(s => setState(s));
          if (respond) respond({ ok: true });
        });
      }
      if (chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.addListener(changes => {
          if (!changes[C.STORAGE_KEY]) return;
          const next = changes[C.STORAGE_KEY].newValue;
          // 忽略自身写回触发的变更，避免 setState → persist → onChanged 回环
          if (JSON.stringify(C.normalizeState(next)) === lastLocalWrite) return;
          setState(next);
        });
      }
    }

    function hasBlurb(node) {
      if (node.nodeType !== 1) return false;
      if (node.matches && node.matches(BLURB_SELECTOR)) return true;
      return !!(node.querySelector && node.querySelector(BLURB_SELECTOR));
    }
    const observer = new MutationObserver(function (mutations) {
      const relevant = mutations.some(m =>
        Array.from(m.addedNodes).concat(Array.from(m.removedNodes)).some(hasBlurb)
      );
      if (relevant) scheduleScan();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    const scheduleMetaCleanup = () => {
      const run = () => {
        const now = Date.now();
        if (now - lastMetaCleanup < 24 * 60 * 60 * 1000) return;
        lastMetaCleanup = now;
        const pruned = C.pruneMeta(metaCache);
        if (Object.keys(pruned.titleCache).length !== Object.keys(metaCache.titleCache).length ||
            Object.keys(pruned.metaFail).length !== Object.keys(metaCache.metaFail).length) {
          metaCache = pruned;
          persistMeta();
        }
      };
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 5000 });
      else setTimeout(run, 5000);
    };
    scheduleMetaCleanup();

    Promise.all([C.loadState(), C.loadMetaCache()]).then(res => {
      state = res[0];
      const legacy = Object.keys(state.titleCache || {}).length || Object.keys(state.metaFail || {}).length;
      metaCache = C.normalizeMeta({
        titleCache: Object.assign({}, res[1].titleCache || {}, state.titleCache || {}),
        metaFail: Object.assign({}, res[1].metaFail || {}, state.metaFail || {})
      });
      state.titleCache = {};
      state.metaFail = {};
      if (legacy) persistMeta();
      window.AO3CRReading.apply(C.getReading(state));
      applyFilters();
      sidebar.refresh();
      sidebar.reposition();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

})();
