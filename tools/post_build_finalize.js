#!/usr/bin/env node
/**
 * 构建后收尾：
 * - 可选：用 uuid 映射对构建产物做一次性替换（不改源码）
 * - 可选：将自定义 logo.png / slogan.png 覆盖到构建目录根（替换 Cocos 默认图）
 *
 * 用法：
 *   node tools/post_build_finalize.js <build_dir> [--uuid-map <file>] [--logo <file>] [--slogan <file>]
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
  const opts = { buildDir: args[0], uuidMap: null, logo: null, slogan: null, dropConsole: true };
  for (let i = 1; i < args.length; i++) {
    const a = args[i];
    if (a === '--uuid-map') opts.uuidMap = args[++i];
    else if (a === '--logo') opts.logo = args[++i];
    else if (a === '--slogan') opts.slogan = args[++i];
    else if (a === '--no-drop-console') opts.dropConsole = false;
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
    const rel = p.replace(/^\\?\.\\//, '');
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

async function main() {
  const { buildDir, uuidMap, logo, slogan, dropConsole } = parseArgs();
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
  console.log(`\n[2/3] 覆盖构建图标（可选）`);
  const logoRes = copyIfProvided(logo, path.join(buildDir, 'logo.png'));
  if (logo) console.log(logoRes.copied ? '  ✅ logo.png 已覆盖' : `  ⚠️ logo.png 未覆盖: ${logoRes.error || '未知原因'}`);
  const sloganRes = copyIfProvided(slogan, path.join(buildDir, 'slogan.png'));
  if (slogan) console.log(sloganRes.copied ? '  ✅ slogan.png 已覆盖' : `  ⚠️ slogan.png 未覆盖: ${sloganRes.error || '未知原因'}`);

  // 3) 去除 console 输出（默认启用，可用 --no-drop-console 关闭）
  if (dropConsole) {
    console.log(`\n[3/3] 去除 console 输出（非引擎代码）`);
    const excludes = ['cocos/', 'cocos-js/'];
    const jsFiles = walk(buildDir, true, excludes);
    let totalSaved = 0;
    for (const f of jsFiles) totalSaved += dropConsoleInFile(f);
    console.log(`  ✅ 已处理 ${jsFiles.length} 个 JS 文件，减少 ${Math.round(totalSaved/1024)}KB`);
  } else {
    console.log(`\n[3/3] 去除 console 输出：已跳过`);
  }

  console.log('\n🎉 构建收尾完成');
}

main().catch(e => { console.error(e); process.exit(1); });
