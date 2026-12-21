import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

// 真浏览器测试只依赖本机 Chrome/Chromium；不下载浏览器，也不加入运行时依赖。
const chrome = process.env.CHROME_BIN || 'google-chrome';
if (typeof WebSocket !== 'function') throw new Error('浏览器测试需要提供全局 WebSocket 的 Node.js（22.4 或更新版本）');
const temp = await mkdtemp(join(tmpdir(), 'dts-browser-'));
let processHandle;
let socket;
try {
  const output = await build({ entryPoints: ['test/browser-fixture.js'], bundle: true, write: false,
    format: 'iife', platform: 'browser', target: 'chrome120', logLevel: 'silent' });
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    [data-composer-card]{width:320px;margin:30px;padding:8px}
    #seat,#row{display:flex;align-items:center;gap:5px;width:300px}
    #menu{width:320px}
    </style></head><body><div data-composer-card>
    <button id="other" aria-haspopup="menu"><span>Other</span><span>Low</span></button>
    <button id="seat" aria-haspopup="menu" aria-expanded="true" aria-controls="menu">
      <span><span data-provider-id="p" data-model-id="m">High</span></span><span id="effort">Low</span>
    </button><div id="plugin"></div></div>
    <div id="menu" data-model-menu><button id="row" role="menuitem"><span>推理等级</span><span id="row-value">Low</span></button></div>
    <script>${output.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script></body></html>`;
  const page = join(temp, 'fixture.html');
  await writeFile(page, html);
  processHandle = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--remote-debugging-port=0', `--user-data-dir=${temp}/profile`, pathToFileURL(page).href], { stdio: 'ignore' });
  let processError;
  processHandle.on('error', error => { processError = error; });
  let port;
  for (let i = 0; i < 100; i++) {
    if (processError) throw processError;
    if (processHandle.exitCode !== null) throw new Error(`浏览器提前退出: ${processHandle.exitCode}`);
    try { port = Number((await readFile(join(temp, 'profile/DevToolsActivePort'), 'utf8')).split('\n')[0]); break; }
    catch { await new Promise(resolve => setTimeout(resolve, 100)); }
  }
  if (!port) throw new Error('浏览器调试接口启动超时');
  let target;
  for (let i = 0; i < 100; i++) {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    target = targets.find(item => item.type === 'page' && item.url.startsWith('file:'));
    if (target) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!target) throw new Error('未找到测试页面');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  let id = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    const msg = JSON.parse(event.data);
    const request = pending.get(msg.id);
    if (!request) return;
    pending.delete(msg.id);
    clearTimeout(request.timer);
    if (msg.error) request.reject(new Error(msg.error.message)); else request.resolve(msg.result);
  });
  function call(method, params = {}) {
    return new Promise((resolve, reject) => {
      const next = ++id;
      const timer = setTimeout(() => { pending.delete(next); reject(new Error(`浏览器调用超时: ${method}`)); }, 15000);
      pending.set(next, { resolve, reject, timer });
      socket.send(JSON.stringify({ id: next, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception.description);
    return result.result.value;
  }
  for (let i = 0; i < 100 && !(await evaluate('!!window.fixture && !!document.querySelector(".dts-range")')); i++) {
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  assert.equal(await evaluate('!!document.querySelector(".dts-range")'), true, '滑杆未挂载到模拟官方菜单');
  const before = await evaluate(`(() => ({ model: document.querySelector('[data-model-id]').textContent,
    effort: document.querySelector('#effort').textContent, meterBefore: document.querySelector('#effort').previousElementSibling?.className }))()`);
  assert.deepEqual(before, { model: 'High', effort: 'Low', meterBefore: 'dts-seat' });

  const rect = await evaluate(`(() => { const r = document.querySelector('.dts-range').getBoundingClientRect(); return { left:r.left, right:r.right, y:r.top+r.height/2 }; })()`);
  async function mouse(type, x, y, buttons) {
    await call('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 });
  }
  await mouse('mouseMoved', rect.left + 15, rect.y, 0);
  await mouse('mousePressed', rect.left + 15, rect.y, 1);
  await mouse('mouseMoved', rect.right - 15, rect.y, 1);
  const dragging = await evaluate(`({ model:document.querySelector('[data-model-id]').textContent, effort:document.querySelector('#effort').textContent, calls:window.fixture.calls.length })`);
  assert.deepEqual(dragging, { model: 'High', effort: 'Max', calls: 0 }, '拖动中应预览档位且不修改模型名称');
  await mouse('mouseReleased', rect.right - 15, rect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.deepEqual(await evaluate('window.fixture.calls'), ['max'], '松手应仅提交一次');

  await evaluate('document.querySelector(".dts-range").focus()');
  await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
  await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.deepEqual(await evaluate('window.fixture.calls'), ['max', 'high'], '键盘应切换一个档位');
  const sampled = [];
  for (const space of ['srgb', 'oklab', 'oklch']) {
    await evaluate(`window.fixture.setColorSpace('${space}')`);
    await new Promise(resolve => setTimeout(resolve, 60));
    const result = await evaluate(`(() => { const reference=document.createElement('span');
      reference.style.color='color-mix(in ${space === 'oklch' ? 'oklch shorter hue' : space}, #ff0000 50%, #00ff00)';
      document.body.append(reference); const expected=getComputedStyle(reference).color; reference.remove(); return { expected,
      seat:getComputedStyle(document.querySelector('#effort')).color,
      row:getComputedStyle(document.querySelector('#row-value')).color,
      gradient:getComputedStyle(document.querySelector('.dts-slider__fill'), '::before').backgroundImage }; })()`);
    assert.equal(result.seat, result.row, '菜单和模型按钮颜色应保持同步');
    if (space !== 'srgb') assert.equal(result.seat, result.expected, '档位文字应使用浏览器同色彩空间的中点');
    assert.ok(space === 'srgb' ? result.gradient.startsWith('linear-gradient(') : result.gradient.includes(space),
      `滑杆渐变应使用 ${space}，实际为 ${result.gradient}`);
    sampled.push(result.seat);
  }
  assert.equal(new Set(sampled).size, 3, '中间档位应随插值空间变化');
  await mouse('mousePressed', rect.left + 15, rect.y, 1);
  await mouse('mouseMoved', rect.right - 15, rect.y, 1);
  await evaluate(`document.querySelector('.dts-range').dispatchEvent(new PointerEvent('pointercancel', { bubbles:true, pointerId:1 }))`);
  await mouse('mouseReleased', rect.right - 15, rect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.deepEqual(await evaluate('window.fixture.calls'), ['max', 'high'], '指针取消不应提交');

  // 在相同轨道坐标采样中档与最高档，确认渐变不会随填充宽度重新缩放。
  await evaluate("window.fixture.setColorSpace('srgb')");
  await new Promise(resolve => setTimeout(resolve, 300));
  const geometry = await evaluate(`(() => { const track=document.querySelector('.dts-slider__track').getBoundingClientRect();
    const fill=document.querySelector('.dts-slider__fill').getBoundingClientRect();
    return { x:Math.round(track.left+track.width*0.25), y:Math.round(track.top+6), track:track.width, fill:fill.width,
      gradient:parseFloat(getComputedStyle(document.querySelector('.dts-slider__fill'),'::before').width) }; })()`);
  assert.ok(geometry.fill < geometry.track * 0.6 && Math.abs(geometry.gradient - geometry.track) < 1, '中档渐变应按整个轨道绘制');
  async function pixel(x, y) {
    const screenshot = await call('Page.captureScreenshot', { format: 'png' });
    return evaluate(`new Promise((resolve,reject) => { const image=new Image(); image.onload=() => {
      const canvas=document.createElement('canvas'); canvas.width=image.width; canvas.height=image.height;
      const ctx=canvas.getContext('2d'); ctx.drawImage(image,0,0); resolve([...ctx.getImageData(${x},${y},1,1).data]);
    }; image.onerror=reject; image.src='data:image/png;base64,${screenshot.data}'; })`);
  }
  const middlePixel = await pixel(geometry.x, geometry.y);
  await evaluate('document.querySelector(".dts-range").focus()');
  await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
  await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
  await new Promise(resolve => setTimeout(resolve, 300));
  const maxPixel = await pixel(geometry.x, geometry.y);
  assert.ok(middlePixel.slice(0, 3).every((value, index) => Math.abs(value-maxPixel[index]) <= 2),
    `同一轨道位置的颜色不应因填充变长而改变: ${middlePixel} / ${maxPixel}`);
  assert.ok(middlePixel[0] > middlePixel[1], `四分之一处不应提前出现终点颜色: ${middlePixel}`);
  await evaluate("document.querySelector('#row').style.width='220px'");
  await new Promise(resolve => setTimeout(resolve, 250));
  const resized = await evaluate(`(() => { const track=document.querySelector('.dts-slider__track').getBoundingClientRect();
    return { track:track.width, gradient:parseFloat(getComputedStyle(document.querySelector('.dts-slider__fill'),'::before').width),
      effect:parseFloat(getComputedStyle(document.querySelector('.dts-slider__fill'),'::after').width) }; })()`);
  assert.ok(resized.track < geometry.track && Math.abs(resized.gradient-resized.track) < 1 && Math.abs(resized.effect-resized.track) < 1,
    '调整宽度后基础和动效渐变都应跟随轨道宽度');
  await evaluate("document.querySelector('#row').style.width='300px'");
  await new Promise(resolve => setTimeout(resolve, 80));
  await evaluate('window.fixture.setEffectColors()');
  await new Promise(resolve => setTimeout(resolve, 250));
  const effect = await evaluate(`(() => { const fill=document.querySelector('.dts-slider__fill');
    return { active:fill.dataset.max, background:getComputedStyle(fill,'::after').backgroundImage,
      width:parseFloat(getComputedStyle(fill,'::after').width), track:document.querySelector('.dts-slider__track').getBoundingClientRect().width }; })()`);
  assert.ok(effect.active === 'true' && effect.background.includes('255') && Math.abs(effect.width-effect.track) < 1,
    '触发动效后应使用自定义渐变并保持轨道宽度');
  await evaluate('window.fixture.setLevelColors()');
  await evaluate('document.querySelector(".dts-range").focus()');
  await call('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
  await call('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 });
  await new Promise(resolve => setTimeout(resolve, 300));
  const levelEffect = await evaluate(`(() => { const fill=document.querySelector('.dts-slider__fill'); const overlay=getComputedStyle(fill,'::after');
    return { active:fill.dataset.max, mode:fill.dataset.effectLevel, image:overlay.backgroundImage,
      color:overlay.backgroundColor, seat:getComputedStyle(document.querySelector('#effort')).color,
      row:getComputedStyle(document.querySelector('#row-value')).color }; })()`);
  assert.deepEqual(levelEffect, { active:'true', mode:'true', image:'none', color:'rgb(128, 128, 255)',
    seat:'rgb(128, 128, 255)', row:'rgb(128, 128, 255)' }, '动效逐档应在浏览器中绘制与文字一致的单色');

  // 跟随配色与独立渐变都从竖条底部起按完整高度绘制，同一位置不随档位重排色谱。
  for (const mode of ['follow', 'custom']) {
    await evaluate(`window.fixture.setMeterGradient('${mode}')`);
    if (mode === 'custom') {
      await evaluate('document.querySelector(".dts-range").focus()');
      await call('Input.dispatchKeyEvent', { type:'rawKeyDown', key:'ArrowLeft', code:'ArrowLeft', windowsVirtualKeyCode:37 });
      await call('Input.dispatchKeyEvent', { type:'keyUp', key:'ArrowLeft', code:'ArrowLeft', windowsVirtualKeyCode:37 });
    }
    await new Promise(resolve => setTimeout(resolve, 500));
    const meter = await evaluate(`(() => { const bar=document.querySelector('.dts-seat__meter').getBoundingClientRect();
      const fill=document.querySelector('.dts-seat__meterFill'); const style=getComputedStyle(fill);
      return { x:Math.floor(bar.left+bar.width/2), y:Math.floor(bar.bottom-7), height:bar.height,
        fillHeight:fill.getBoundingClientRect().height, backgroundSize:style.backgroundSize }; })()`);
    assert.ok(meter.fillHeight < meter.height && meter.fillHeight > 7 &&
      Math.abs(parseFloat(meter.backgroundSize.split(' ')[1])-meter.height) < 0.5,
      `${mode} 中档竖条应以完整容器高度绘制渐变：${JSON.stringify(meter)}`);
    const before = await pixel(meter.x, meter.y);
    await evaluate('document.querySelector(".dts-range").focus()');
    await call('Input.dispatchKeyEvent', { type:'rawKeyDown', key:'ArrowRight', code:'ArrowRight', windowsVirtualKeyCode:39 });
    await call('Input.dispatchKeyEvent', { type:'keyUp', key:'ArrowRight', code:'ArrowRight', windowsVirtualKeyCode:39 });
    await new Promise(resolve => setTimeout(resolve, 500));
    const after = await pixel(meter.x, meter.y);
    // 竖条只有 4px 宽，弹性高度的子像素取整会带来少量抗锯齿差异。
    assert.ok(before.slice(0,3).every((value,index) => Math.abs(value-after[index]) <= 8),
      `${mode} 同一竖条位置不应因填充高度变化而改变颜色：${before} / ${after}`);
    if (mode === 'custom') {
      await evaluate(`(() => { window.meterStyleWrites=0; window.meterObserver=new MutationObserver(records => { window.meterStyleWrites+=records.length });
        window.meterObserver.observe(document.querySelector('.dts-seat__meterFill'),{attributes:true,attributeFilter:['style']});
        for(let i=0;i<10;i++){const node=document.createElement('i');document.body.append(node);node.remove()} })()`);
      await new Promise(resolve => setTimeout(resolve, 100));
      assert.equal(await evaluate('window.meterStyleWrites'), 0, '无关页面更新不应重复写入竖条渐变');
      await evaluate('window.meterObserver.disconnect()');
    }
  }

  // rc.4 增加图标容器；官方替换按钮内容时，桥应重找档位而不是复用失联节点。
  await evaluate(`document.querySelector('#seat').innerHTML = '<span><svg><title>图标</title></svg></span><span><span data-provider-id="p" data-model-id="m">High</span></span><span>Low</span><span id="effort">High</span>'`);
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.deepEqual(await evaluate(`({model:document.querySelector('[data-model-id]').textContent, meter:document.querySelector('#effort').previousElementSibling?.className})`),
    { model: 'High', meter: 'dts-seat' }, '带团队图标的结构应重挂到档位');
  await evaluate(`document.querySelector('#seat').innerHTML = '<span><svg><title>图标</title></svg></span><span id="model-fallback">High</span><span id="effort">High</span>'`);
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.deepEqual(await evaluate(`({model:document.querySelector('#model-fallback').textContent, meter:document.querySelector('#effort').previousElementSibling?.className})`),
    { model: 'High', meter: 'dts-seat' }, '缺少模型标记时应兼容官方回退标签');
  await evaluate(`document.querySelector('#seat').innerHTML = '<span><span data-provider-id="p" data-model-id="m">High</span></span>'`);
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.equal(await evaluate(`document.querySelector('#seat .dts-seat') === null && document.querySelector('[data-model-id]').textContent === 'High'`), true,
    '无档位文字时不能修改同名模型');
  await evaluate(`document.querySelector('#seat').innerHTML = '<span><span data-provider-id="p" data-model-id="m">High</span></span><span id="effort">High</span>'`);
  await new Promise(resolve => setTimeout(resolve, 80));
  const colors = await evaluate(`(() => {
    const e=document.createElement('span'); document.body.append(e);
    const values=['srgb','oklab','oklch shorter hue'].map(space => {
      const value='color-mix(in '+space+', #ff0000 50%, #00ff00)';
      e.style.color=value; return { supported:CSS.supports('color',value), computed:getComputedStyle(e).color };
    }); e.remove(); return values;
  })()`);
  assert.ok(colors.every(value => value.supported && value.computed), '浏览器必须能解析三种插值空间');
  assert.notEqual(colors[0].computed, colors[1].computed);
  assert.notEqual(colors[1].computed, colors[2].computed);
  if (process.argv.includes('--profile')) {
    await call('Performance.enable');
    const metrics = async () => Object.fromEntries((await call('Performance.getMetrics')).metrics.map(item => [item.name, item.value]));
    const runStream = async () => {
      const before = await metrics();
      const duration = await evaluate(`new Promise(resolve => { let count=0; const start=performance.now();
        function frame() { const node=document.createElement('div'); document.body.append(node); node.remove();
          if (++count < 120) requestAnimationFrame(frame); else resolve(performance.now()-start); }
        requestAnimationFrame(frame); })`);
      const after = await metrics();
      return { elapsedMs: Math.round(duration), taskMs: Math.round((after.TaskDuration - before.TaskDuration) * 1000),
        scriptMs: Math.round((after.ScriptDuration - before.ScriptDuration) * 1000) };
    };
    const enabled = await runStream();
    await evaluate('window.fixture.destroy()');
    const disabled = await runStream();
    console.log('模拟 120 帧页面更新（启用 / 卸载）:', JSON.stringify({ enabled, disabled }));
  } else await evaluate('window.fixture.destroy()');
  assert.equal(await evaluate('document.querySelectorAll(".dts-seat,.dts-inline").length'), 0, '卸载应清理插入的节点');
  console.log('真实 Chromium：官方结构、重名、拖动与取消、键盘、滑杆及竖条颜色和卸载检查通过');
} finally {
  if (socket) socket.close();
  if (processHandle && processHandle.exitCode === null) {
    processHandle.kill();
    await new Promise(resolve => { processHandle.once('exit', resolve); setTimeout(resolve, 2000).unref(); });
  }
  // Chromium 的子进程可能在主进程退出后短暂写入配置目录。
  await rm(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
