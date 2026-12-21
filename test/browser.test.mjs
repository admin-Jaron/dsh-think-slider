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
    format: 'iife', platform: 'browser', target: 'chrome120', logLevel: 'silent', plugins: [{ name:'ui-stub', setup(builder) {
    builder.onResolve({ filter:/^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({path:'ui', namespace:'stub'}));
    builder.onLoad({filter:/.*/,namespace:'stub'}, () => ({loader:'js',resolveDir:process.cwd(),contents:`
      import React from 'react';
      export const Button=React.forwardRef(({variant,size,children,...p},ref)=>React.createElement('button',{...p,ref},children));
      export const MenuSurface=React.forwardRef(({children,...p},ref)=>React.createElement('div',{...p,ref},children));
      export const IconLightOutlineMedium=p=>React.createElement('svg',{...p,width:p.size || 16,height:p.size || 16,'data-icon':'light'});
      export const IconDarkOutlineMedium=p=>React.createElement('svg',{...p,width:p.size || 16,height:p.size || 16,'data-icon':'dark'});
      export const IconFollowsystemOutlineMedium=p=>React.createElement('svg',{...p,width:p.size || 16,height:p.size || 16,'data-icon':'system'});
      export const Tag=({children,tone,...p})=>React.createElement('span',{...p,'data-tone':tone},children);
      export const Input=({icon,...p})=>React.createElement('span',null,icon,React.createElement('input',p));
      export const Switch=({checked,onChange,label})=>React.createElement('button',{role:'switch','aria-label':label,'aria-checked':checked,onClick:()=>onChange(!checked)});
    `}));
  }}] });
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    [data-composer-card]{width:320px;margin:30px;padding:8px}
    #seat,#row{display:flex;align-items:center;gap:5px;width:300px}
    #menu{width:320px}
    </style><style data-plugin="@deepseek-ai/dsh-client-ui-model-selection" data-path="src/client/ModelSelect.module.css">
    @scope ([data-plugin="@deepseek-ai/dsh-client-ui-model-selection"]) to ([data-plugin]:not([data-plugin="@deepseek-ai/dsh-client-ui-model-selection"])) {
    .x_badgedName{display:inline-flex}.x_badgedNameText{}.x_badge{}.x_chevron{}.x_chevronOpen{transform:rotate(180deg)}.x_menu{box-sizing:border-box;position:fixed;padding:4px}.x_settingsMenu{width:240px}.x_trigger{}.x_triggerLabel{}
    .x_cell{box-sizing:border-box;display:flex;align-items:center;gap:6px;min-width:100%;height:34px;padding:0 8px}.x_cellLabel{color:rgb(1,2,3)}.x_cellValue{flex:1;text-align:right}
    }
    </style><style data-plugin="@deepseek-ai/dsh-client-ui-conversation" data-path="src/client/skeleton/InputBar.module.css">
    @scope ([data-plugin="@deepseek-ai/dsh-client-ui-conversation"]) to ([data-plugin]:not([data-plugin="@deepseek-ai/dsh-client-ui-conversation"])) {
    .c_card{background:rgb(3,4,5)}.c_scroll{}.c_grow{}.c_input{}.c_placeholder{}
    .c_row{display:flex;justify-content:space-between}.c_tools{display:flex}.c_modes{}.c_trailing{display:flex}.c_add{}.c_primary{}
    }
    </style></head><body><div data-composer-card>
    <button id="other" aria-haspopup="menu"><span>Other</span><span>Low</span></button>
    <button id="seat" aria-haspopup="menu" aria-expanded="true" aria-controls="menu">
      <span><span data-provider-id="p" data-model-id="m">High</span></span><span id="effort">Low</span>
    </button><div id="plugin"></div></div>
    <div id="menu" data-model-menu><button id="row" role="menuitem"><span>推理等级</span><span id="row-value">Low</span></button></div><div id="preview"></div>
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
  await new Promise(resolve => setTimeout(resolve, 200));
  const hostPreview = await evaluate(`(() => {const menu=document.querySelector('[data-dts-part="preview-menu"]');
    const label=menu.querySelector('.x_cellLabel'); return { width:menu.getBoundingClientRect().width,
      padding:getComputedStyle(menu).paddingTop, position:getComputedStyle(menu).position,
      color:label&&getComputedStyle(label).color }; })()`);
  assert.deepEqual(hostPreview, {width:240,padding:'4px',position:'relative',color:'rgb(1, 2, 3)'},
    '预览应复用官方菜单宽度、内边距和文字行样式，并留在预览内');
  const layout = await evaluate(`(() => { const row=document.querySelector('[data-dts-part="preview-effort-row"]');
    const host=row.querySelector('.dts-inline'), slider=host&&host.querySelector('[data-dts-part="preview-slider"]');
    const card=document.querySelector('[data-dts-part="preview-composer"]');
    const seat=document.querySelector('[data-dts-part="preview-seat"]');
    return { nested:!!slider, top:getComputedStyle(row).paddingTop, bottom:getComputedStyle(row).paddingBottom,
      inset:Math.round(row.getBoundingClientRect().width-slider.getBoundingClientRect().width),
      card:card.classList.contains('c_card'), background:getComputedStyle(card).backgroundColor, seat:seat.classList.contains('x_trigger') }; })()`);
  assert.deepEqual(layout, {nested:true,top:'10px',bottom:'10px',inset:20,card:true,background:'rgb(3, 4, 5)',seat:true},
    '预览滑杆应嵌在档位行内，和会话使用相同边距，并复用官方输入框与模型按钮样式');
  const anchored = await evaluate(`(() => {const stage=document.querySelector('[data-dts-part="preview-stage"]').getBoundingClientRect();
    const menu=document.querySelector('[data-dts-part="preview-menu"]').getBoundingClientRect();
    const seat=document.querySelector('[data-dts-part="preview-seat"]').getBoundingClientRect();
    return {gap:seat.top-menu.bottom,right:menu.right-seat.right,limited:Math.max(0,stage.left+menu.width-seat.right)}; })()`);
  assert.ok(Math.abs(anchored.gap-8)<1 && Math.abs(anchored.right-anchored.limited)<1,
    '菜单应悬浮在模型按钮上方，空间不足时保持在预览内：'+JSON.stringify(anchored));
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="preview-seat"]').textContent.includes('High')`), true,
    '预览模型名称来自当前会话的官方目录');
  assert.equal(await evaluate(`document.querySelector('[data-test="official-permission"]').textContent`), 'Workspace Write',
    '权限由官方注册组件读取会话及官方目录');
  assert.equal(await evaluate(`!!document.querySelector('[data-test="official-plan"]')`), false, '计划关闭时不显示官方计划组件');
  await evaluate(`window.fixture.setPlan({active:true,pending:false})`);
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(await evaluate(`!!document.querySelector('[data-test="official-plan"]')`), true, '计划开启时由官方组件显示');
  await evaluate(`window.fixture.setPlan({active:false,pending:false})`);
  const beforePreviewInteraction = await evaluate('window.fixture.calls.length');
  assert.deepEqual(await evaluate(`(() => { const p=document.querySelector('[data-test="official-permission"]');
    p.click(); return { title:p.title, inert:!!p.closest('[inert]'), pointer:getComputedStyle(p).pointerEvents }; })()`),
    {title:'Permission help',inert:false,pointer:'auto'}, '权限可悬浮显示官方提示，但点击不可执行');
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="preview-seat"] .x_badge')?.textContent`), 'Test badge', '模型徽章使用官方 Tag 和样式');
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="preview-send"]').disabled`), true);
  await evaluate(`(() => {const input=document.querySelector('[data-dts-part="preview-input"]'); input.innerText='预览文字'; input.dispatchEvent(new InputEvent('input',{bubbles:true}));})()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await evaluate(`({disabled:document.querySelector('[data-dts-part="preview-send"]').disabled, placeholder:!!document.querySelector('.c_placeholder')})`),
    {disabled:false,placeholder:false}, '输入文字后启用发送样式并隐藏占位');
  await evaluate(`document.querySelector('[data-dts-part="preview-send"]').click()`);
  await evaluate(`(() => {const input=document.querySelector('[data-dts-part="preview-input"]'); input.innerText=' '; input.dispatchEvent(new InputEvent('input',{bubbles:true}));})()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="preview-send"]').disabled`), true, '空白文字不可发送');
  assert.equal(await evaluate('window.fixture.calls.length'), beforePreviewInteraction, '预览权限和发送按钮不得修改会话');
  const callCount = await evaluate('window.fixture.calls.length');
  await evaluate(`document.querySelector('#preview').style.width='700px'`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await evaluate(`(() => {function row(label) {return document.querySelector('input[aria-label="'+label+' HEX"]').closest('.dts-card__field').getBoundingClientRect();}
    const base=[row('颜色区间 起始色'),row('颜色区间 深色 起始色')], effect=[row('动效配色 起始色'),row('动效配色 深色 起始色')];
    return {base:Math.abs(base[0].top-base[1].top)<1,effect:Math.abs(effect[0].top-effect[1].top)<1};})()`),
    {base:true,effect:true}, '空间足够时基础色与动效色的浅深配置应分别同行');

  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(await evaluate(`(() => {const a=document.querySelector('.dts-preview__appearance').getBoundingClientRect();
    const m=document.querySelector('[data-dts-part="preview-menu"]').getBoundingClientRect(); return a.right <= m.left && a.top < m.bottom && a.bottom > m.top;})()`), true,
    '空间足够时外观切换应位于菜单左侧');
  await evaluate(`(() => {const node=document.querySelector('.dts-preview__appearance');
    node.style.setProperty('--dsw-alias-bg-module-platform','rgb(10, 20, 30)');
    node.style.setProperty('--dsw-alias-appearance-selected-fill','rgb(40, 50, 60)');
    node.style.setProperty('--dsw-alias-appearance-selected-border','rgb(70, 80, 90)');})()`);
  assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('.dts-preview__appearance button'), button => ({
    selected:button.getAttribute('aria-pressed'), background:getComputedStyle(button).backgroundColor }))`),
    [{selected:'false',background:'rgb(10, 20, 30)'},{selected:'false',background:'rgb(10, 20, 30)'},
      {selected:'true',background:'rgb(40, 50, 60)'}], '外观选项应使用官方普通和选中配色');
  await evaluate(`document.querySelector('.dts-preview__appearance button').click()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.dts-preview__appearance button')).backgroundColor`), 'rgb(40, 50, 60)',
    '切换外观后选中配色应同步移动');
  assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('.dts-preview__appearance button svg'), icon => icon.dataset.icon)`),
    ['light','dark','system'], '外观切换应使用对应的官方图标');
  assert.deepEqual(await evaluate(`(() => {const a=document.querySelector('.dts-preview__appearance');
    const buttons=[...a.querySelectorAll('button')].map(b=>b.getBoundingClientRect());
    const card=document.querySelector('[data-dts-part="preview-composer"]').getBoundingClientRect();
    return {horizontal:buttons.every(b=>Math.abs(b.top-buttons[0].top)<1), aboveCard:a.getBoundingClientRect().bottom<=card.top};})()`),
    {horizontal:true,aboveCard:true}, '外观选项应横向排列且不得覆盖输入框');
  await evaluate(`document.querySelector('#preview').style.width=''`);
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(await evaluate(`document.querySelector('.dts-preview__appearance').getBoundingClientRect().bottom <= document.querySelector('[data-dts-part="preview-composer"]').getBoundingClientRect().top`), true,
    '窄屏换行时外观选项也不能遮挡输入框');
  const initialHeight = await evaluate(`document.querySelector('[data-dts-part="preview"]').getBoundingClientRect().height`);
  await evaluate(`document.querySelector('[data-dts-part="preview-seat"]').click()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-dts-part="preview-menu"]')).visibility`), 'hidden', '点击预览模型按钮应收起菜单');
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="preview"]').getBoundingClientRect().height`), initialHeight, '菜单展开和收起不得改变预览高度');
  await evaluate(`document.querySelector('[data-dts-part="preview-seat"]').click()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(await evaluate(`!!document.querySelector('[data-dts-part="preview-range"]')`), true, '再次点击应恢复滑杆');
  assert.equal(await evaluate('window.fixture.calls.length'), callCount, '预览操作不得修改会话');
  await evaluate(`document.querySelector('[data-dts-key="sliderOn"] [role="switch"]').click()`);
  await evaluate(`document.querySelector('[data-dts-key="menuTextColor"] [role="switch"]').click()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="preview-menu"]') === null`), true);
  await evaluate(`document.querySelector('[data-dts-key="menuTextColor"] [role="switch"]').click()`);
  await new Promise(resolve => setTimeout(resolve, 50));
  await evaluate(`document.querySelector('[data-dts-part="preview-menu"]').style.width='180px'`);
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.equal(await evaluate(`(() => {const menu=document.querySelector('[data-dts-part="preview-menu"]').getBoundingClientRect();
    const seat=document.querySelector('[data-dts-part="preview-seat"]').getBoundingClientRect();
    const stage=document.querySelector('[data-dts-part="preview-stage"]').getBoundingClientRect();
    return Math.abs(menu.right-seat.right-Math.max(0,stage.left+menu.width-seat.right))<1;})()`), true,
    '菜单恢复后宽度变化仍应重新定位');
  await evaluate(`document.querySelector('[data-dts-part="preview-menu"]').style.width=''`);
  await evaluate(`document.querySelector('[data-dts-key="sliderOn"] [role="switch"]').click()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  await evaluate(`document.querySelector('style[data-path$="ModelSelect.module.css"]').textContent =
    '.y_menu{box-sizing:border-box;padding:7px}.y_settingsMenu{width:190px}.y_trigger{}.y_triggerLabel{}.y_cell{display:flex}.y_cellLabel{}.y_cellValue{}'`);
  await new Promise(resolve => setTimeout(resolve, 250));
  assert.deepEqual(await evaluate(`(() => {const m=document.querySelector('[data-dts-part="preview-menu"]');
    return {width:m.getBoundingClientRect().width,padding:getComputedStyle(m).paddingTop,updated:m.classList.contains('y_menu')}; })()`),
    {width:190,padding:'7px',updated:true}, '官方样式更新后应重新识别并应用');
  await evaluate(`document.querySelector('style[data-path$="ModelSelect.module.css"]').textContent = '.broken_menu{}'`);
  await new Promise(resolve => setTimeout(resolve, 250));
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="preview-menu"]').hasAttribute('data-dts-host-style')`), false,
    '官方样式结构无法识别时应退回插件的预览样式');
  // 两种方式的预览取消均恢复原档位。
  const previewInitial = await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`);
  const previewCancelRect = await evaluate(`(() => {const r=document.querySelector('[data-dts-part="preview-range"]').getBoundingClientRect(); return {left:r.left,right:r.right,y:r.top+r.height/2};})()`);
  const previewOtherX = previewInitial === 0 ? previewCancelRect.right-15 : previewCancelRect.left+15;
  await mouse('mousePressed', previewOtherX, previewCancelRect.y, 1);
  assert.notEqual(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewInitial,
    '取消前预览应已切到其他档位');
  await evaluate(`document.querySelector('[data-dts-part="preview-range"]').dispatchEvent(new PointerEvent('pointercancel', {bubbles:true,pointerId:1}))`);
  await mouse('mouseReleased', previewOtherX, previewCancelRect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewInitial,
    '逐档吸附预览取消时应恢复原档位');

  // 预览草稿与会话保存分离，拖动中以像素验证圆钮和填充。
  await evaluate(`document.querySelector('[aria-label="滑杆拖动方式"] button:last-child').click()`);
  await new Promise(resolve => setTimeout(resolve, 40));
  await mouse('mousePressed', previewOtherX, previewCancelRect.y, 1);
  assert.notEqual(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewInitial,
    '跟随模式取消前预览应已切到其他档位');
  await evaluate(`document.querySelector('[data-dts-part="preview-range"]').dispatchEvent(new PointerEvent('pointercancel', {bubbles:true,pointerId:1}))`);
  await mouse('mouseReleased', previewOtherX, previewCancelRect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewInitial,
    '跟随模式预览取消时应恢复原档位');
  const previewRect = await evaluate(`(() => {const r=document.querySelector('[data-dts-part="preview-range"]').getBoundingClientRect(); return {left:r.left,width:r.width,y:r.top+r.height/2};})()`);
  const previewX = previewRect.left + 14 + (previewRect.width - 28) * 0.37;
  await mouse('mouseMoved', previewX, previewRect.y, 0);
  await mouse('mousePressed', previewX, previewRect.y, 1);
  await mouse('mouseMoved', previewX, previewRect.y, 1);
  const previewFollow = await evaluate(`(() => {const root=document.querySelector('[data-dts-part="preview-slider"]');
    const thumb=root.querySelector('.dts-slider__thumb').getBoundingClientRect(); return {following:root.dataset.dtsFollowing,center:thumb.left+thumb.width/2};})()`);
  assert.equal(previewFollow.following, 'true', '预览应即时采用草稿的跟随模式');
  assert.ok(Math.abs(previewFollow.center-previewX)<1, '预览圆钮应跟随指针');
  const previewMeterPct = await evaluate(`(() => {const bar=document.querySelector('[data-dts-part="preview-seat-think"] .dts-seat__meter');
    return bar.firstElementChild.getBoundingClientRect().height / bar.getBoundingClientRect().height;})()`);
  assert.ok(Math.abs(previewMeterPct-0.37)<0.02, '预览指示条高度应连续跟随滑杆位置');
  await mouse('mouseReleased', previewX, previewRect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="preview-slider"]').hasAttribute('data-dts-following')`), false, '预览松手应结束跟随');
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="slider"]').hasAttribute('data-dts-following')`), false, '未保存草稿不改变会话');
  await evaluate(`document.querySelector('.dts-card__save').click()`);
  await new Promise(resolve => setTimeout(resolve, 50));
  const sessionX = rect.left + 14 + (rect.right - rect.left - 28) * 0.37;
  await mouse('mouseMoved', sessionX, rect.y, 0);
  await mouse('mousePressed', sessionX, rect.y, 1);
  await mouse('mouseMoved', sessionX, rect.y, 1);
  const follow = await evaluate(`(() => {const root=document.querySelector('[data-dts-part="slider"]');
    const thumb=root.querySelector('.dts-slider__thumb').getBoundingClientRect();
    const track=root.querySelector('.dts-slider__track').getBoundingClientRect();
    const fill=root.querySelector('.dts-slider__fill').getBoundingClientRect();
    return {following:root.dataset.dtsFollowing,center:thumb.left+thumb.width/2,fillEnd:fill.right,trackLeft:track.left,calls:window.fixture.calls.length};})()`);
  assert.equal(follow.following, 'true', '保存后会话应采用跟随模式');
  assert.ok(Math.abs(follow.center-sessionX)<1 && Math.abs(follow.fillEnd-sessionX)<1, '圆钮和填充应连续跟随指针');
  const meterPct = await evaluate(`(() => {const bar=document.querySelector('#seat .dts-seat__meter');
    return bar.firstElementChild.getBoundingClientRect().height / bar.getBoundingClientRect().height;})()`);
  assert.ok(Math.abs(meterPct-0.37)<0.02, '会话指示条应连续跟随滑杆比例');
  const nearbyX = sessionX + 8;
  await mouse('mouseMoved', nearbyX, rect.y, 1);
  assert.ok(Math.abs(await evaluate(`(() => {const t=document.querySelector('[data-dts-part="slider"] .dts-slider__thumb').getBoundingClientRect();return t.left+t.width/2;})()`) - nearbyX)<1,
    '不跨档移动时圆钮仍应跟随指针');
  await mouse('mouseReleased', nearbyX, rect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 170));
  const snapped = await evaluate(`(() => {const root=document.querySelector('[data-dts-part="slider"]');
    const thumb=root.querySelector('.dts-slider__thumb').getBoundingClientRect();return {following:root.hasAttribute('data-dts-following'), center:thumb.left+thumb.width/2,calls:window.fixture.calls.length};})()`);
  assert.equal(snapped.following, false, '松手应结束跟随');
  assert.ok(Math.abs(snapped.center-(rect.left+(rect.right-rect.left)/2))<1, '松手应吸附到最近档位');
  assert.ok(snapped.calls-follow.calls <= 1, '松手最多提交一次');
  assert.ok(Math.abs(await evaluate(`(() => {const bar=document.querySelector('#seat .dts-seat__meter');
    return bar.firstElementChild.getBoundingClientRect().height / bar.getBoundingClientRect().height;})()`) - 0.5)<0.02,
    '松手后指示条应与中档的 50% 位置一致');
  const callsBeforeCancel = snapped.calls;
  await mouse('mousePressed', rect.left+15, rect.y, 1);
  await mouse('mouseMoved', rect.right-15, rect.y, 1);
  await evaluate(`document.querySelector('.dts-range').dispatchEvent(new PointerEvent('pointercancel', {bubbles:true,pointerId:1}))`);
  await mouse('mouseReleased', rect.right-15, rect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(await evaluate('window.fixture.calls.length'), callsBeforeCancel, '跟随模式取消拖动不得提交');
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="slider"]').hasAttribute('data-dts-following')`), false, '取消应清除连续位置');
  assert.ok(Math.abs(await evaluate(`(() => {const bar=document.querySelector('#seat .dts-seat__meter');
    return bar.firstElementChild.getBoundingClientRect().height / bar.getBoundingClientRect().height;})()`) - 0.5)<0.02,
    '取消拖动后指示条应恢复原档位高度');
  // 没有 Off 的目录中，最低和最高档也与滑杆两端一致。
  await evaluate('document.querySelector(".dts-range").focus()');
  await call('Input.dispatchKeyEvent', { type:'rawKeyDown', key:'Home', code:'Home', windowsVirtualKeyCode:36 });
  await call('Input.dispatchKeyEvent', { type:'keyUp', key:'Home', code:'Home', windowsVirtualKeyCode:36 });
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(await evaluate(`document.querySelector('#seat .dts-seat__meterFill').getBoundingClientRect().height`), 0,
    '只有思考档的模型在最低档时，指示条应为 0%');
  await evaluate('window.fixture.setIndicator(false)');
  await new Promise(resolve => setTimeout(resolve, 40));
  const beforeHiddenDrag = await evaluate('window.fixture.calls.length');
  await mouse('mousePressed', sessionX, rect.y, 1);
  await mouse('mouseMoved', nearbyX, rect.y, 1);
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('#seat .dts-seat')).display`), 'none', '关闭指示条后拖动不应重新显示');
  await mouse('mouseReleased', nearbyX, rect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(await evaluate('window.fixture.calls.length'), beforeHiddenDrag + 1, '关闭指示条不影响滑杆提交');
  await evaluate('window.fixture.setIndicator(true)');
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.ok(Math.abs(await evaluate(`(() => {const bar=document.querySelector('#seat .dts-seat__meter');
    return bar.firstElementChild.getBoundingClientRect().height / bar.getBoundingClientRect().height;})()`) - 0.5)<0.02,
    '重新开启指示条后应显示当前档位');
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
