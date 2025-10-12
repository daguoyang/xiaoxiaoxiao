#!/usr/bin/env node
/**
 * 简易构建产物审计：
 * - 检查是否存在 BUILD_SIG 注入
 * - 检查是否仍引用 engine plugin（plugin:cocos）
 * - 显示 project.config.json 的 libVersion 与 appid（用于人工确认）
 */
const fs = require('fs');
const path = require('path');

function read(p) {
  try { return fs.readFileSync(p, 'utf8'); } catch { return null; }
}

function grep(root, needle) {
  const out = [];
  const walk = (d) => {
    for (const n of fs.readdirSync(d)) {
      const p = path.join(d, n);
      const st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else if (p.endsWith('.js') || p.endsWith('.json')) {
        const s = read(p) || '';
        if (s.includes(needle)) out.push(p);
      }
    }
  };
  walk(root);
  return out;
}

function main() {
  const dir = process.argv[2] || 'build/wechatgame';
  if (!fs.existsSync(dir)) {
    console.error(`构建目录不存在: ${dir}`);
    process.exit(2);
  }
  const gameJs = path.join(dir, 'game.js');
  const hasSig = (read(gameJs) || '').includes('globalThis.BUILD_SIG');
  const pluginRefs = grep(path.join(dir, 'src'), 'plugin:cocos/');
  const projCfgRaw = read(path.join(dir, 'project.config.json'));
  let libVersion = 'unknown', appid = 'unknown';
  try {
    const json = JSON.parse(projCfgRaw || '{}');
    libVersion = json?.libVersion || 'missing';
    appid = json?.appid || 'missing';
  } catch {}

  console.log('=== 构建审计 ===');
  console.log(`BUILD_SIG: ${hasSig ? '✅ 存在' : '❌ 缺失'}`);
  console.log(`plugin:cocos 引用: ${pluginRefs.length ? '❌ 仍存在' : '✅ 已清除'}`);
  console.log(`libVersion: ${libVersion}`);
  console.log(`appid: ${appid}`);

  const ok = hasSig && pluginRefs.length === 0;
  process.exit(ok ? 0 : 1);
}

main();

