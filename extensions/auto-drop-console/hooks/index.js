/*
 * Builder hooks: remove console.* calls from non-engine JS after build.
 * Works when building via Cocos Creator GUI as well.
 */
const fs = require('fs');
const path = require('path');

function walk(dir, excludes = []) {
  const list = [];
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const rel = p.replace(/\\/g, '/');
    if (excludes.some((ex) => rel.includes(ex))) continue;
    const st = fs.statSync(p);
    if (st.isDirectory()) list.push(...walk(p, excludes));
    else if (p.endsWith('.js')) list.push(p);
  }
  return list;
}

function dropConsoleInSource(src) {
  // 1) remove statement-level console.*(...);
  src = src.replace(/(^|[;\n\r\s])\s*console\.(log|debug|info|warn|error)\s*\([^;]*?\)\s*;?/g, (m, p1) => (p1 || ''));
  // 2) inline occurrences -> replace with 0 to keep syntax valid
  src = src.replace(/console\.(log|debug|info|warn|error)\s*\([^)]*?\)/g, '0');
  return src;
}

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true });
  for (const n of fs.readdirSync(src)) {
    const s = path.join(src, n);
    const d = path.join(dest, n);
    const st = fs.statSync(s);
    if (st.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function rmDir(dir) {
  if (!fs.existsSync(dir)) return;
  for (const n of fs.readdirSync(dir)) {
    const p = path.join(dir, n);
    const st = fs.statSync(p);
    if (st.isDirectory()) rmDir(p);
    else fs.unlinkSync(p);
  }
  fs.rmdirSync(dir);
}

async function onAfterBuild(options, result) {
  try {
    const platform = options?.platform || result?.platform || 'unknown';
    const dest = result?.dest || result?.outputDir || options?.dest || options?.buildPath;
    if (!dest || !fs.existsSync(dest)) {
      console.info('[auto-drop-console] skip: build dir not found');
      return;
    }
    // Only act on WeChat and Web-like targets; harmless on others but we keep it scoped
    const supported = ['wechatgame', 'web-mobile', 'web-desktop'];
    if (!supported.includes(platform)) {
      console.info(`[auto-drop-console] skip platform: ${platform}`);
      return;
    }
    // 1) drop console from non-engine JS
    const excludes = ['cocos/', 'cocos-js/'];
    const files = walk(dest, excludes);
    let totalSaved = 0;
    for (const f of files) {
      try {
        const before = fs.readFileSync(f, 'utf8');
        const after = dropConsoleInSource(before);
        if (after !== before) {
          fs.writeFileSync(f, after);
          totalSaved += (before.length - after.length);
        }
      } catch (e) {
        // ignore a single file error
      }
    }
    console.info(`[auto-drop-console] processed ${files.length} files, saved ~${Math.round(totalSaved/1024)}KB`);

    // 2) subpackify start-scene bundle (move to subpackages and patch configs)
    const startSceneAssets = path.join(dest, 'assets', 'start-scene');
    const subpackagesDir = path.join(dest, 'subpackages');
    const startSceneSub = path.join(subpackagesDir, 'start-scene');
    if (fs.existsSync(startSceneAssets)) {
      fs.mkdirSync(subpackagesDir, { recursive: true });
      // Move folder
      const { renameSync } = fs;
      try { renameSync(startSceneAssets, startSceneSub); }
      catch (e) { copyDir(startSceneAssets, startSceneSub); rmDir(startSceneAssets); }
      // Patch game.json subpackages list
      const gameJsonPath = path.join(dest, 'game.json');
      if (fs.existsSync(gameJsonPath)) {
        const gameCfg = JSON.parse(fs.readFileSync(gameJsonPath, 'utf8'));
        gameCfg.subpackages = gameCfg.subpackages || [];
        const exists = gameCfg.subpackages.some(s => s && (s.name === 'start-scene' || s.root === 'subpackages/start-scene/'));
        if (!exists) gameCfg.subpackages.push({ name: 'start-scene', root: 'subpackages/start-scene/' });
        fs.writeFileSync(gameJsonPath, JSON.stringify(gameCfg, null, 2));
      }
      // Patch src/settings.json: add to assets.subpackages and remove from preloadBundles if present
      const settingsPath = path.join(dest, 'src', 'settings.json');
      if (fs.existsSync(settingsPath)) {
        const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        settings.assets = settings.assets || {};
        settings.assets.subpackages = settings.assets.subpackages || [];
        if (!settings.assets.subpackages.includes('start-scene')) settings.assets.subpackages.push('start-scene');
        if (Array.isArray(settings.assets.preloadBundles)) {
          settings.assets.preloadBundles = settings.assets.preloadBundles.filter(b => b && b.bundle !== 'start-scene');
        }
        fs.writeFileSync(settingsPath, JSON.stringify(settings));
      }
      console.info('[auto-drop-console] moved start-scene to subpackages/start-scene and patched configs');
    } else {
      console.info('[auto-drop-console] no assets/start-scene found; skip subpackify');
    }
  } catch (e) {
    console.warn('[auto-drop-console] failed:', e?.message || e);
  }
}

module.exports = { onAfterBuild };
