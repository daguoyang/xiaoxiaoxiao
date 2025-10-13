#!/usr/bin/env node
/**
 * 构建后收尾：
 * - 可选：用 uuid 映射对构建产物做一次性替换（不改源码）
 * - 可选：将自定义 logo.png / slogan.png 覆盖到构建目录根（替换 Cocos 默认图）
 *
 * 用法：
 *   node tools/post_build_finalize.js <build_dir>
 *       [--uuid-map <file>] [--logo <file>] [--slogan <file>]
 *       [--no-drop-console]
 *       [--no-engine-plugin] [--lib-version <v>] [--appid <id>]
 *       [--sig <string>]
 *       [--disturb <tag>]   // e.g. d3
 *
 * 说明：
 * - 若未提供 --uuid-map，将自动寻找 uuid_remaining_map_*.json 的最新文件；找不到则跳过
 * - --logo/--slogan 路径请传入你当前工程中希望使用的文件
 */

const fs = require('fs');
const path = require('path');
const PostBuildUUIDReplacer = require('../post_build_uuid_replace');

function parseArgs() {
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.log('用法: node tools/post_build_finalize.js <build_dir> [--uuid-map <file>] [--logo <file>] [--slogan <file>]');
    process.exit(1);
  }
  const opts = {
    buildDir: args[0],
    uuidMap: null,
    logo: null,
    slogan: null,
    dropConsole: true,
    noEnginePlugin: false,
    libVersion: null,
    appid: null,
    sig: null,
    disturb: null,
  };
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === '--uuid-map') opts.uuidMap = args[++i];
    else if (a === '--logo') opts.logo = args[++i];
    else if (a === '--slogan') opts.slogan = args[++i];
    else if (a === '--no-drop-console') opts.dropConsole = false;
    else if (a === '--no-engine-plugin') opts.noEnginePlugin = true;
    else if (a === '--lib-version') opts.libVersion = args[++i];
    else if (a === '--appid') opts.appid = args[++i];
    else if (a === '--sig') opts.sig = args[++i];
    else if (a === '--disturb') opts.disturb = args[++i] || 'd3';
  }
  return opts;
}

function latestRemainingMap() {
  const files = fs.readdirSync('.').filter(f => f.startsWith('uuid_remaining_map_') && f.endsWith('.json'));
  if (!files.length) return null;
  return files.sort().slice(-1)[0];
}

function copyIfProvided(src, dest) {
  if (!src) return { copied: false };
  if (!fs.existsSync(src)) return { copied: false, error: `文件不存在: ${src}` };
  fs.copyFileSync(src, dest);
  return { copied: true };
}

function walk(dir, filterJs = true, excludes = []) {
  const out = [];
  for (const e of fs.readdirSync(dir)) {
    const p = path.join(dir, e);
    const rel = p.replace(/\\/g, '/').replace(/^\.\//, '');
    if (excludes.some(ex => rel.includes(ex))) continue;
    const st = fs.statSync(p);
    if (st.isDirectory()) out.push(...walk(p, filterJs, excludes));
    else if (!filterJs || p.endsWith('.js')) out.push(p);
  }
  return out;
}

function dropConsoleInFile(file) {
  let src = fs.readFileSync(file, 'utf8');
  const before = src.length;
  // 1) 去掉以语句形式出现的 console.* 调用（最常见，minify 后也符合）
  src = src.replace(/(^|;|\n)\s*console\.(log|debug|info|warn|error)\s*\([^;]*?\)\s*;?/g, (m, p1) => p1 || '');
  // 2) 极少数内联场景，用 0 替换，避免破坏语法
  src = src.replace(/console\.(log|debug|info|warn|error)\s*\([^)]*?\)/g, '0');
  if (src.length !== before) {
    fs.writeFileSync(file, src);
    return before - src.length;
  }
  return 0;
}

function patchJsonFile(file, mutator) {
  if (!fs.existsSync(file)) return { changed: false, reason: 'missing' };
  try {
    const raw = fs.readFileSync(file, 'utf8');
    const obj = JSON.parse(raw);
    const before = JSON.stringify(obj);
    const afterObj = mutator(obj) || obj;
    const after = JSON.stringify(afterObj);
    if (after !== before) {
      fs.writeFileSync(file, JSON.stringify(afterObj, null, 2));
      return { changed: true };
    }
    return { changed: false };
  } catch (e) {
    return { changed: false, error: e.message };
  }
}

function disableEnginePlugin(buildDir) {
  const gameJson = path.join(buildDir, 'game.json');
  const importMapJs = path.join(buildDir, 'src', 'import-map.js');
  const res1 = patchJsonFile(gameJson, (cfg) => {
    if (cfg && cfg.plugins && cfg.plugins.cocos) {
      delete cfg.plugins;
    }
    return cfg;
  });
  let res2 = { changed: false };
  if (fs.existsSync(importMapJs)) {
    const src = fs.readFileSync(importMapJs, 'utf8');
    const replaced = src.replace(/"plugin:cocos\//g, '"../cocos-js/');
    if (replaced !== src) {
      fs.writeFileSync(importMapJs, replaced);
      res2.changed = true;
    }
  }
  return { game: res1, importMap: res2 };
}

function setWechatProjectConfig(buildDir, libVersion, appid) {
  const proj = path.join(buildDir, 'project.config.json');
  const res = patchJsonFile(proj, (cfg) => {
    if (!cfg || typeof cfg !== 'object') return cfg;
    if (libVersion) cfg.libVersion = libVersion;
    if (appid) cfg.appid = appid;
    return cfg;
  });
  return res;
}

function injectBuildSig(buildDir, sig) {
  const gameJs = path.join(buildDir, 'game.js');
  if (!fs.existsSync(gameJs)) return { injected: false, reason: 'missing game.js' };
  const stamp = new Date().toISOString();
  const defaultSig = `definger-d3-${stamp}`;
  const payload = {
    sig: sig || defaultSig,
    ts: stamp,
  };
  const snippet = `;try{globalThis.BUILD_SIG=${JSON.stringify(payload)};globalThis.__BUILD_SIG=globalThis.BUILD_SIG;}catch(e){}`;
  const raw = fs.readFileSync(gameJs, 'utf8');
  if (raw.includes('globalThis.BUILD_SIG')) return { injected: false, reason: 'exists' };
  fs.writeFileSync(gameJs, snippet + '\n' + raw);
  return { injected: true };
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

function writeJson(file, obj) {
  try { fs.writeFileSync(file, JSON.stringify(obj, null, 2)); return true; } catch { return false; }
}

function rotateArray(arr, tag = 'd3') {
  if (!Array.isArray(arr) || arr.length < 2) return arr;
  const sum = Array.from(tag).reduce((a, c) => a + c.charCodeAt(0), 0);
  const k = sum % arr.length;
  if (k === 0) return arr;
  return arr.slice(k).concat(arr.slice(0, k));
}

function disturbSubpackagesAndPreloads(buildDir, tag = 'd3') {
  const gameJsonPath = path.join(buildDir, 'game.json');
  const settingsPath = path.join(buildDir, 'src', 'settings.json');
  const res = { game: false, settings: false };

  const g = readJson(gameJsonPath);
  if (g) {
    if (Array.isArray(g.subpackages)) {
      g.subpackages = rotateArray(g.subpackages, tag);
    }
    g.disturb = tag;
    res.game = writeJson(gameJsonPath, g);
  }

  const s = readJson(settingsPath);
  if (s && s.assets) {
    if (Array.isArray(s.assets.subpackages)) {
      s.assets.subpackages = rotateArray(s.assets.subpackages, tag);
    }
    if (Array.isArray(s.assets.preloadBundles)) {
      // 兼容对象/字符串两种形式
      const arr = s.assets.preloadBundles;
      const mapped = arr.map(it => it && typeof it === 'object' ? it : { bundle: it });
      const rotated = rotateArray(mapped, tag);
      s.assets.preloadBundles = rotated;
    }
    s.disturb = tag;
    res.settings = writeJson(settingsPath, s);
  }
  return res;
}

async function main() {
  const { buildDir, uuidMap, logo, slogan, dropConsole, noEnginePlugin, libVersion, appid, sig, disturb } = parseArgs();
  if (!fs.existsSync(buildDir)) {
    console.error(`构建目录不存在: ${buildDir}`);
    process.exit(1);
  }

  // 1) UUID 替换（可选）
  let mappingFile = uuidMap;
  if (!mappingFile) mappingFile = latestRemainingMap();
  if (mappingFile && fs.existsSync(mappingFile)) {
    console.log(`\n[1/2] UUID 替换: 使用映射 ${mappingFile}`);
    const replacer = new PostBuildUUIDReplacer();
    await replacer.execute(buildDir, mappingFile);
  } else {
    console.log('\n[1/2] UUID 替换: 未提供映射表，跳过（如需替换可传 --uuid-map）');
  }

  // 2) 覆盖 logo/slogan（可选）
  console.log(`\n[2/6] 覆盖构建图标（可选）`);
  const logoRes = copyIfProvided(logo, path.join(buildDir, 'logo.png'));
  if (logo) console.log(logoRes.copied ? '  ✅ logo.png 已覆盖' : `  ⚠️ logo.png 未覆盖: ${logoRes.error || '未知原因'}`);
  const sloganRes = copyIfProvided(slogan, path.join(buildDir, 'slogan.png'));
  if (slogan) console.log(sloganRes.copied ? '  ✅ slogan.png 已覆盖' : `  ⚠️ slogan.png 未覆盖: ${sloganRes.error || '未知原因'}`);

  // 3) 去除 console 输出（默认启用，可用 --no-drop-console 关闭）
  if (dropConsole) {
    console.log(`\n[3/6] 去除 console 输出（非引擎代码）`);
    const excludes = ['cocos/', 'cocos-js/'];
    const jsFiles = walk(buildDir, true, excludes);
    let totalSaved = 0;
    for (const f of jsFiles) totalSaved += dropConsoleInFile(f);
    console.log(`  ✅ 已处理 ${jsFiles.length} 个 JS 文件，减少 ${Math.round(totalSaved/1024)}KB`);
  } else {
    console.log(`\n[3/6] 去除 console 输出：已跳过`);
  }

  // 4) 关闭引擎插件模式 / 设置 libVersion / appid（可选）
  if (noEnginePlugin || libVersion || appid) {
    console.log(`\n[4/6] WeChat 配置兜底（引擎插件/版本号/AppID）`);
    if (noEnginePlugin) {
      const res = disableEnginePlugin(buildDir);
      const im = res.importMap.changed ? 'import-map.js 已改写' : 'import-map.js 未改写';
      const gj = res.game.changed ? 'game.json 已去除 plugins' : 'game.json 无需修改或缺失';
      console.log(`  ✅ 关闭引擎插件: ${gj}；${im}`);
    }
    if (libVersion || appid) {
      const res = setWechatProjectConfig(buildDir, libVersion, appid);
      console.log(res.changed ? '  ✅ project.config.json 已写入' : '  ℹ️ project.config.json 无需修改或缺失');
    }
  }

  // 5) 注入构建签名（可选；默认生成）
  const sigRes = injectBuildSig(buildDir, sig);
  if (sigRes.injected) console.log(`\n[5/6] 已注入 BUILD_SIG`);
  else console.log(`\n[5/6] BUILD_SIG: ${sigRes.reason === 'exists' ? '已存在，跳过' : '注入失败，缺少入口脚本'}`);

  // 6) 分包与首屏扰动（可选）
  if (disturb) {
    console.log(`\n[6/6] 分包与首屏扰动: 标记 ${disturb}`);
    const dr = disturbSubpackagesAndPreloads(buildDir, disturb);
    console.log(`  game.json: ${dr.game ? '✅ 已写入' : '⚠️ 未修改或缺失'}`);
    console.log(`  src/settings.json: ${dr.settings ? '✅ 已写入' : '⚠️ 未修改或缺失'}`);
  }

  console.log('\n🎉 构建收尾完成');
}

main().catch(e => { console.error(e); process.exit(1); });
