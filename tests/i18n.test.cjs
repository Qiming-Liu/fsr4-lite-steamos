// SPDX-License-Identifier: BSD-3-Clause
// src/i18n: Chinese only when Steam is in Chinese, whole messages put together from their parts, names left alone.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), test = require('node:test'), vm = require('node:vm');
const ts = require('typescript');
const src = path.resolve(__dirname, '..', 'src', 'i18n');

function load(language, file = 'translate.ts') {
  const seen = new Map();
  const steam = new Proxy({}, { get: (_, name) => name });
  const make = (type, props) => ({ type, props });
  const open = name => {
    if (seen.has(name)) return seen.get(name);
    const mod = { exports: {} };
    seen.set(name, mod.exports);
    const js = ts.transpileModule(fs.readFileSync(path.join(src, name), 'utf8'), { compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
    vm.runInNewContext(js, { module: mod, exports: mod.exports, LocalizationManager: { m_rgLocalesToUse: [language] },
      require: id => id === '@decky/ui' ? steam : id === 'react/jsx-runtime' ? { jsx: make, jsxs: make, Fragment: 'Fragment' }
        : open(`${path.basename(id)}.ts`) });
    return mod.exports;
  };
  return open(file);
}

test('other languages keep the English text and React\'s own jsx()', () => {
  for (const language of ['english', 'en-us', 'de-de', 'zh-tw']) {
    assert.equal(load(language).translate('Your games'), 'Your games');
    assert.equal(load(language, 'jsx-runtime.ts').jsx('div', { children: 'Your games' }).props.children, 'Your games');
  }
});

test('Chinese texts, with names, numbers and several sentences', () => {
  const { translate } = load('zh-cn');
  for (const [english, chinese] of [
    ['Your games', '你的游戏'],
    ['Restart Control?', '重启《Control》？'],
    ['Then restart the game and pick FSR, DLSS or XeSS in its graphics settings.', '安装后重启游戏，在画面设置里选 FSR、DLSS 或 XeSS。'],
    ['No upscaler files · loads as dxgi.dll', '没有超分文件 · 加载文件名 dxgi.dll'],
    ['DLSS · FSR 3.1 · loads as dxgi.dll', 'DLSS · FSR 3.1 · 加载文件名 dxgi.dll'],
    ["Updated 3 games. 1 running game updates once it's closed.", '已更新 3 个游戏。有 1 个正在运行的游戏会在关闭后更新。'],
    ['The release ZIP could not be downloaded (the server took too long).', '安装包下载失败（服务器响应太慢）。'],
    ['DLSS → FSR 4.1.2 Lite, 1280×720 → 1920×1080 (Quality)', 'DLSS → FSR 4.1.2 Lite，1280×720 → 1920×1080（质量）'],
  ]) assert.equal(translate(english), chinese);
  for (const name of ['God of War', "Marvel's Spider-Man 2", 'dxgi.dll', 'Mr. Prepper', '2.2.52']) assert.equal(translate(name), name);
});

test('jsx() translates what Steam draws and leaves the plugin\'s own props alone', () => {
  const { jsx, jsxs } = load('zh-cn', 'jsx-runtime.ts');
  assert.equal(jsxs('span', { children: [4, ' set up', ' · 2 active'] }).props.children, '已安装 4 个 · 2 个已生效');
  assert.equal(jsx('ToggleField', { label: 'Set sharpness' }).props.label, '自定义锐度');
  const own = () => null;
  assert.equal(jsx(own, { label: 'Restart needed' }).props.label, 'Restart needed');
  assert.equal(jsx('style', { children: '.a { content: "Off"; }' }).props.children, '.a { content: "Off"; }');
});
