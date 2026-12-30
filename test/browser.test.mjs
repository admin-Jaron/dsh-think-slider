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
      export const Button=React.forwardRef(({variant,size,children,...p},ref)=>React.createElement('button',{...p,ref,'data-ui-size':size},children));
      export const MenuSurface=React.forwardRef(({children,...p},ref)=>React.createElement('div',{...p,ref},children));
      export const IconDragDotsFillRegular=p=>React.createElement('svg',{...p,'data-icon':'drag-dots'});
      export const IconLightOutlineMedium=p=>React.createElement('svg',{...p,width:p.size || 16,height:p.size || 16,'data-icon':'light'});
      export const IconDarkOutlineMedium=p=>React.createElement('svg',{...p,width:p.size || 16,height:p.size || 16,'data-icon':'dark'});
      export const IconFollowsystemOutlineMedium=p=>React.createElement('svg',{...p,width:p.size || 16,height:p.size || 16,'data-icon':'system'});
      export const Tag=({children,tone,...p})=>React.createElement('span',{...p,'data-tone':tone},children);
      export const Input=({icon,className,...p})=>React.createElement('span',{className:'test-input-wrap '+(className||'')},icon&&React.createElement('span',{className:'test-input-icon'},icon),React.createElement('input',p));
      export const Switch=({checked,onChange,label})=>React.createElement('button',{role:'switch','aria-label':label,'aria-checked':checked,onClick:()=>onChange(!checked)});
    `}));
  }}] });
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    :root{--dsw-alias-interactive-bg-hover:rgb(30, 40, 50);--dsw-alias-label-primary:rgb(11, 22, 33);--dsw-alias-border-l4:rgb(120, 120, 120)}
    [data-composer-card]{width:320px;margin:30px;padding:8px}
    #seat,#row{display:flex;align-items:center;gap:5px;width:300px}
    #menu{width:320px}
    button[data-ui-size="sm"]{height:28px;font-size:12px;line-height:18px;padding:0 10px}
    .test-input-wrap{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 8px;border:.5px solid transparent;font-family:Arial,sans-serif}
    .test-input-icon{display:inline-flex;width:16px;height:16px;align-items:center;justify-content:center}
    .test-input-wrap>input{flex:1;min-width:0;border:0;outline:0;padding:0;background:transparent;font:14px/22px Arial,sans-serif}
    </style><style data-plugin="@deepseek-ai/dsh-client-ui-settings-models" data-path="src/client/ModelsSection.module.css">
    @scope ([data-plugin="@deepseek-ai/dsh-client-ui-settings-models"]) {
    .m_modelEntry{border:.5px solid rgb(120,120,120);display:grid;grid-template-columns:1fr 28px}
    .m_modelRow{display:grid;grid-column:1/-1;grid-template-columns:subgrid}.m_modelSummary{display:flex;justify-content:flex-start;padding-left:10px}
    .m_modelEntry:not([draggable="true"]) .m_modelSummary{cursor:pointer}
    .m_modelSummaryId{color:var(--dsw-alias-label-primary)}.m_modelGrip{}
    .m_modelEntry:has(.m_modelSummary:hover){background:var(--dsw-alias-interactive-bg-hover)}.m_modelEntry[data-dragging]{opacity:.5}
    }
    </style><style data-plugin="@deepseek-ai/dsh-client-ui-model-selection" data-path="src/client/ModelSelect.module.css">
    @scope ([data-plugin="@deepseek-ai/dsh-client-ui-model-selection"]) to ([data-plugin]:not([data-plugin="@deepseek-ai/dsh-client-ui-model-selection"])) {
    .x_badgedName{display:inline-flex}.x_badgedNameText{}.x_badge{}.x_chevron{}.x_chevronOpen{transform:rotate(180deg)}.x_menu{box-sizing:border-box;position:fixed;padding:4px}.x_settingsMenu{width:240px}.x_trigger{display:flex;align-items:center;gap:4px}.x_triggerLabel{}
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
  await evaluate(`window.fixture.setEffort('max')`);
  await new Promise(resolve => setTimeout(resolve, 100));
  await evaluate(`(() => {
    const old = document.querySelector('#row');
    window.previousSlider = document.querySelector('[data-dts-part="slider"]');
    const replacement = document.createElement('button');
    replacement.id = 'row'; replacement.setAttribute('role', 'menuitem');
    replacement.innerHTML = '<span>推理等级</span><span id="row-value">Max</span>';
    old.replaceWith(replacement);
  })()`);
  await new Promise(resolve => setTimeout(resolve, 120));
  assert.equal(await evaluate(`(() => {const slider=document.querySelector('[data-dts-part="slider"]');
    return !!slider && slider!==window.previousSlider && parseFloat(slider.style.getPropertyValue('--dts-bubble-distance'))>0;})()`), true,
    '官方菜单行同帧替换后应重新观察气泡移动距离');
  const beforeRowResize = await evaluate(`parseFloat(document.querySelector('[data-dts-part="slider"]').style.getPropertyValue('--dts-bubble-distance'))`);
  await evaluate(`document.querySelector('#row').style.width='180px'`);
  await new Promise(resolve => setTimeout(resolve, 160));
  const afterRowResize = await evaluate(`parseFloat(document.querySelector('[data-dts-part="slider"]').style.getPropertyValue('--dts-bubble-distance'))`);
  assert.ok(Number.isFinite(afterRowResize) && afterRowResize !== beforeRowResize,
    `替换后的滑杆改变宽度时应更新气泡移动距离: ${beforeRowResize} → ${afterRowResize}`);
  await evaluate(`document.querySelector('#row').style.width=''`);
  await evaluate(`window.fixture.setEffort('low')`);
  await evaluate(`(() => {window.fixture.setEffortLabel('思考强度');
    const old=document.querySelector('#row'), row=old.cloneNode(false);
    row.innerHTML='<span>思考强度</span><span id="row-value">Low</span>'; old.replaceWith(row);})()`);
  await new Promise(resolve => setTimeout(resolve, 100));
  assert.equal(await evaluate(`!!document.querySelector('#row [data-dts-part="slider"]')`), true,
    '官方词典和菜单文案变化后应识别新行');
  await evaluate(`(() => {window.fixture.setEffortLabel('推理等级');
    const old=document.querySelector('#row'), row=old.cloneNode(false);
    row.innerHTML='<span>推理等级</span><span id="row-value">Low</span>'; old.replaceWith(row);})()`);
  await new Promise(resolve => setTimeout(resolve, 100));
  await evaluate('window.fixture.mountSecondary()');
  await new Promise(resolve => setTimeout(resolve, 100));
  assert.equal(await evaluate(`!!document.querySelector('#row [data-dts-part="range"]') &&
    !!document.querySelector('#row2 [data-dts-part="range"]') && !!document.querySelector('#seat2 .dts-seat')`), true,
    '两个独立会话输入框应同时注入滑杆和指示条');
  await evaluate(`document.querySelector('#row2 [data-dts-part="range"]').focus()`);
  await call('Input.dispatchKeyEvent', { type:'rawKeyDown', key:'End', code:'End', windowsVirtualKeyCode:35 });
  await call('Input.dispatchKeyEvent', { type:'keyUp', key:'End', code:'End', windowsVirtualKeyCode:35 });
  await new Promise(resolve => setTimeout(resolve, 100));
  assert.deepEqual(await evaluate(`({main:window.fixture.calls, secondary:window.fixture.secondaryCalls(), mainText:document.querySelector('#effort').textContent})`),
    {main:[], secondary:['max'], mainText:'Low'}, '另一个会话的档位操作不得写入主会话');
  await evaluate('window.fixture.unmountSecondary()');
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.equal(await evaluate(`!!document.querySelector('#row [data-dts-part="range"]') && !!document.querySelector('#seat .dts-seat')`), true,
    '关闭另一个会话不得移除当前会话的插件');
  const visualSeatOrder = selector => evaluate(`(() => [...document.querySelector('${selector}').querySelectorAll('[data-dts-seat-part]')]
    .filter(node => getComputedStyle(node).display !== 'none')
    .sort((a,b) => a.getBoundingClientRect().left-b.getBoundingClientRect().left)
    .map(node => node.dataset.dtsSeatPart))()`);
  assert.deepEqual(await visualSeatOrder('#seat'), ['effort','meter','model'], '会话默认按档位、指示条、模型排序');
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['effort','meter','model'], '预览与会话顺序一致');
  await evaluate(`document.querySelector('[aria-label="显示顺序"]').scrollIntoView({block:'center'})`);
  assert.deepEqual(await evaluate(`(() => {const item=document.querySelector('[data-dts-order-item="model"]');
    return {label:item.getAttribute('aria-label'),title:item.getAttribute('title'),text:item.textContent.trim()};})()`),
    {label:null,title:null,text:'显示名称'}, '排序项应直接使用可见文字作为无障碍名称');
  assert.equal(await evaluate(`document.querySelector('[data-dts-order-item="model"]').classList.contains('m_modelEntry')`), true,
    '排序项应引用已加载的官方模型行样式');
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-dts-order-item="model"]')).borderTopColor`), 'rgb(120, 120, 120)',
    '官方模型行样式作用域应覆盖排序项');
  await evaluate(`window.modelOrderSheet=document.querySelector('style[data-plugin="@deepseek-ai/dsh-client-ui-settings-models"]'); window.modelOrderSheet.remove()`);
  await new Promise(resolve => setTimeout(resolve, 200));
  assert.equal(await evaluate(`document.querySelector('[data-dts-order-item="model"]').classList.contains('m_modelEntry')`), false,
    '官方样式未加载时应使用回退样式');
  await evaluate('document.head.append(window.modelOrderSheet)');
  await new Promise(resolve => setTimeout(resolve, 200));
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-dts-order-item="model"]')).borderTopColor`), 'rgb(120, 120, 120)',
    '官方模型样式加载后应自动生效');
  assert.equal(await evaluate(`!!document.querySelector('[data-dts-order-item="model"] [data-icon="drag-dots"]')`), true,
    '排序项应使用官方拖动图标');
  assert.equal(await evaluate(`(() => {const order=document.querySelector('[aria-label="显示顺序"]');
    const meter=document.querySelector('[data-dts-key="seatThink"]');return !!order.closest('.dts-card__group') &&
    !!meter.closest('.dts-card__group') && order.closest('.dts-card__group') !== meter.closest('.dts-card__group') &&
    order.closest('.dts-card__group').parentElement === meter.closest('.dts-card__group').parentElement;})()`), true,
    '显示顺序与指示条应位于同级分组');
  await evaluate(`document.querySelector('[data-dts-key="seatThink"] [role="switch"]').click()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.equal(await evaluate(`document.querySelector('[data-dts-order-item="meter"]') === null`), true, '关闭指示条后排序控件隐藏指示条');
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['effort','model'], '预览同步隐藏指示条');
  await evaluate(`document.querySelector('[data-dts-order-item="model"]').focus()`);
  await call('Input.dispatchKeyEvent', {type:'rawKeyDown',key:'Home',code:'Home',windowsVirtualKeyCode:36});
  await call('Input.dispatchKeyEvent', {type:'keyUp',key:'Home',code:'Home',windowsVirtualKeyCode:36});
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['model','effort'], '指示条关闭时仍可排序其余项目');
  await evaluate(`document.querySelector('[data-dts-key="seatThink"] [role="switch"]').click()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['model','meter','effort'], '重新开启指示条时恢复其位置');
  await evaluate(`document.querySelector('[data-dts-order-item="model"]').focus()`);
  await call('Input.dispatchKeyEvent', {type:'rawKeyDown',key:'End',code:'End',windowsVirtualKeyCode:35});
  await call('Input.dispatchKeyEvent', {type:'keyUp',key:'End',code:'End',windowsVirtualKeyCode:35});
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['meter','effort','model'], '重新开启后仍可排序全部项目');
  await evaluate(`document.querySelector('.dts-card__discard').click()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['effort','meter','model'], '放弃后恢复原排序和开关');
  const controlSizes = await evaluate(`(() => {const item=document.querySelector('[data-dts-order-item="model"]');
    const choice=document.querySelector('[aria-label="档位滑杆 拖动方式"] button');
    const a=getComputedStyle(item),b=getComputedStyle(choice);
    return {heightA:item.getBoundingClientRect().height,heightB:choice.getBoundingClientRect().height,fontA:a.fontSize,fontB:b.fontSize};})()`);
  assert.ok(Math.abs(controlSizes.heightA-controlSizes.heightB)<1 && controlSizes.fontA===controlSizes.fontB,
    `排序项目应与其他选项高度及字号一致: ${JSON.stringify(controlSizes)}`);
  const orderLayout = await evaluate(`(() => {const layout=document.querySelector('.dts-card__orderLayout');
    const group=layout.closest('.dts-card__group');group.style.width='720px';
    const title=layout.querySelector('.dts-card__orderTitle').getBoundingClientRect();
    const items=[...layout.querySelectorAll('[data-dts-order-item]')].map(item=>{const box=item.getBoundingClientRect();
      const text=item.querySelector('.dts-card__orderSummary>span').getBoundingClientRect();
      return {top:box.top,bottom:box.bottom,centerDelta:Math.abs((box.left+box.right-text.left-text.right)/2)};});
    return {sameLine:items.every(item=>item.top<title.bottom && item.bottom>title.top),centered:items.every(item=>item.centerDelta<1)};})()`);
  assert.deepEqual(orderLayout, {sameLine:true,centered:true}, '空间充足时标题与排序项同行，文字在项目内居中');
  assert.equal(await evaluate(`(() => {const group=document.querySelector('.dts-card__orderLayout').closest('.dts-card__group');
    group.style.width='240px';const row=group.getBoundingClientRect();
    const fits=[...group.querySelectorAll('[data-dts-order-item]')].every(node=>{const r=node.getBoundingClientRect();return r.left>=row.left && r.right<=row.right});
    group.style.width='';return fits;})()`), true, '窄屏换行时排序项不应溢出分组');
  const dragRects = await evaluate(`(() => {const r=p => {const b=document.querySelector('[data-dts-order-item="'+p+'"]').getBoundingClientRect();
    return {x:b.left+b.width/2,y:b.top+b.height/2};};return {from:r('model'),to:r('effort')};})()`);
  async function orderMouse(type, point, buttons) { await call('Input.dispatchMouseEvent', {type,x:point.x,y:point.y,button:'left',buttons,clickCount:1}); }
  await orderMouse('mouseMoved', {x:0,y:0}, 0);
  const orderAppearance = () => evaluate(`(() => {const item=document.querySelector('[data-dts-order-item="model"]');
    const style=getComputedStyle(item),label=getComputedStyle(item.querySelector('.dts-card__orderSummary>span'));
    return {background:style.backgroundColor,color:label.color,opacity:style.opacity,labelOpacity:label.opacity,shadow:style.boxShadow};})()`);
  assert.deepEqual(await orderAppearance(), {background:'rgba(0, 0, 0, 0)',color:'rgb(11, 22, 33)',opacity:'1',labelOpacity:'1',shadow:'none'},
    '普通状态应使用模型行的透明背景与文字颜色');
  await orderMouse('mouseMoved', dragRects.from, 0);
  const hoverAppearance=await orderAppearance();
  assert.equal(hoverAppearance.background, 'rgb(30, 40, 50)', '悬停背景应使用官方模型行令牌');
  assert.equal(hoverAppearance.labelOpacity, '1', '悬停时文字不应单独变暗');
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-dts-order-item="model"] .dts-card__orderSummary')).cursor`), 'grab', '模型行文字应显示抓手光标');
  await orderMouse('mousePressed', dragRects.from, 1);
  const dragAppearance=await orderAppearance();
  assert.equal(dragAppearance.opacity, '0.5', '拖动时整行透明度应与官方一致');
  assert.equal(dragAppearance.labelOpacity, '1', '拖动时文字不额外变暗');
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-dts-order-item="model"] .dts-card__orderSummary')).cursor`), 'grabbing', '拖动时文字应继承抓取中的光标');
  await orderMouse('mouseMoved', {x:dragRects.from.x,y:dragRects.from.y-80}, 1);
  assert.equal(await evaluate(`document.querySelector('[data-dts-order-item="model"]').hasAttribute('data-dragging')`), true, '指针离开排序框仍保持拖动');
  await orderMouse('mouseMoved', dragRects.to, 1);
  await orderMouse('mouseReleased', dragRects.to, 0);
  await new Promise(resolve => setTimeout(resolve, 40));
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['model','effort','meter'], '拖动设置立即改变预览顺序');
  assert.deepEqual(await visualSeatOrder('#seat'), ['effort','meter','model'], '未保存前不改变会话顺序');
  await evaluate(`document.querySelector('.dts-card__save').click()`);
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.deepEqual(await visualSeatOrder('#seat'), ['model','effort','meter'], '保存后会话同步排序');
  await evaluate(`document.querySelector('[data-dts-order-item="model"]').focus()`);
  await call('Input.dispatchKeyEvent', {type:'rawKeyDown',key:'End',code:'End',windowsVirtualKeyCode:35});
  await call('Input.dispatchKeyEvent', {type:'keyUp',key:'End',code:'End',windowsVirtualKeyCode:35});
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['effort','meter','model'], '键盘 End 可调整顺序');
  await evaluate(`document.querySelector('.dts-card__save').click()`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await visualSeatOrder('#seat'), ['effort','meter','model'], '保存键盘调整后会话同步');
  await evaluate(`document.querySelector('[data-dts-order-item="effort"]').focus()`);
  await call('Input.dispatchKeyEvent', {type:'rawKeyDown',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});
  await call('Input.dispatchKeyEvent', {type:'keyUp',key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39});
  assert.equal(await evaluate(`document.activeElement?.getAttribute('data-dts-order-item')`), 'effort',
    '键盘排序后应保留焦点以便继续移动');
  await call('Input.dispatchKeyEvent', {type:'rawKeyDown',key:'Home',code:'Home',windowsVirtualKeyCode:36});
  await call('Input.dispatchKeyEvent', {type:'keyUp',key:'Home',code:'Home',windowsVirtualKeyCode:36});
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['effort','meter','model'], '可连续按键恢复顺序');
  const cancelOrderRects = await evaluate(`(() => {const r=p => {const b=document.querySelector('[data-dts-order-item="'+p+'"]').getBoundingClientRect();
    return {x:b.left+b.width/2,y:b.top+b.height/2};};return {from:r('model'),to:r('effort')};})()`);
  await orderMouse('mousePressed', cancelOrderRects.from, 1);
  await orderMouse('mouseMoved', cancelOrderRects.to, 1);
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['model','effort','meter'], '拖动中预览更新');
  await evaluate(`document.querySelector('[data-dts-order-item="model"]').dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:1}))`);
  await orderMouse('mouseReleased', cancelOrderRects.to, 0);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['effort','meter','model'], '取消排序恢复拖动前顺序');
  const blurOrderRects = await evaluate(`(() => {const r=p => {const b=document.querySelector('[data-dts-order-item="'+p+'"]').getBoundingClientRect();
    return {x:b.left+b.width/2,y:b.top+b.height/2};};return {from:r('model'),to:r('effort')};})()`);
  await orderMouse('mousePressed', blurOrderRects.from, 1);
  await orderMouse('mouseMoved', blurOrderRects.to, 1);
  await evaluate(`window.dispatchEvent(new Event('blur'))`);
  await orderMouse('mouseReleased', blurOrderRects.to, 0);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), ['effort','meter','model'], '窗口失焦时取消排序并恢复草稿');
  assert.equal(await evaluate(`document.querySelector('[data-dts-order-item="model"]').hasAttribute('data-dragging')`), false, '失焦后应清除拖动状态');
  for (const order of ['model-meter-effort','model-effort-meter','meter-model-effort','meter-effort-model','effort-model-meter','effort-meter-model']) {
    await evaluate(`window.fixture.setSeatOrder('${order}')`);
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.deepEqual(await visualSeatOrder('#seat'), order.split('-'), `会话应支持顺序 ${order}`);
    assert.deepEqual(await visualSeatOrder('[data-dts-part="preview-seat"]'), order.split('-'), `预览应支持顺序 ${order}`);
  }
  await evaluate(`window.fixture.setSeatDecorations(false)`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await visualSeatOrder('#seat'), ['effort','model'], '关闭全部装饰后仍保留文字排序');
  await evaluate(`window.fixture.setSeatDecorations(true)`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await visualSeatOrder('#seat'), ['effort','meter','model'], '恢复装饰后指示条回到配置位置');
  const stableModel = await evaluate(`(() => {const seat=document.querySelector('#seat');seat.style.width='max-content';seat.style.marginLeft='auto';
    const model=seat.querySelector('[data-dts-seat-part="model"]'); const effort=document.querySelector('#effort');
    const before=model.getBoundingClientRect().right; const old=effort.textContent;effort.textContent='A much longer effort level';
    const after=model.getBoundingClientRect().right;effort.textContent=old;seat.style.width='';seat.style.marginLeft='';return {before,after};})()`);
  assert.ok(Math.abs(stableModel.before-stableModel.after)<1, '右侧对齐时档位文字变长不应推动模型名称');
  await evaluate(`window.fixture.setSeatOrder('invalid')`);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.deepEqual(await visualSeatOrder('#seat'), ['effort','meter','model'], '非法排序应回退默认值');
  await evaluate('window.scrollTo(0,0)');
  const colorInputFit = await evaluate(`(() => {const wrapper=document.querySelector('.dts-card__color');
    const input=wrapper.querySelector('input[type="text"]');
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const css=getComputedStyle(input);ctx.font=[css.fontWeight,css.fontSize,css.fontFamily].join(' ');
    return {width:wrapper.getBoundingClientRect().width,available:input.clientWidth,required:ctx.measureText('#FFFFFF').width};})()`);
  assert.ok(colorInputFit.width===100 && colorInputFit.available>=colorInputFit.required,
    `颜色控件应保持紧凑且完整显示 HEX: ${JSON.stringify(colorInputFit)}`);
  assert.deepEqual(await evaluate(`(() => {const inputs=[...document.querySelectorAll('input[aria-label="动效配色 浅色 起始色"]')];
    return {types:inputs.map(input=>input.type).sort(),indices:document.querySelectorAll('.dts-card__colorIndex').length};})()`),
    {types:['color','text'],indices:0}, '颜色选择与输入共用名称、保留起始色语义，页面不显示额外序号');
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
    const afterPosition = await evaluate(`(() => {const r=document.querySelector('.dts-seat__meter').getBoundingClientRect();
      return {x:Math.floor(r.left+r.width/2), y:Math.floor(r.bottom-7)};})()`);
    const after = await pixel(afterPosition.x, afterPosition.y);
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
  assert.deepEqual(await visualSeatOrder('#seat'), ['effort','meter','model'], '宿主替换按钮子节点后应恢复排序');
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('#seat > span:first-child')).order`), '0', '前置图标维持位置');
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
  const previewPlaceholder = () => evaluate(`(() => ({ text:document.querySelector('.c_placeholder')?.textContent,
    label:document.querySelector('[data-dts-part="preview-input"]').getAttribute('aria-label') }))()`);
  assert.deepEqual(await previewPlaceholder(), {text:'输入框占位',label:'输入框占位'}, '普通模式应使用官方普通占位文案');
  assert.equal(await evaluate(`!!document.querySelector('[data-test="official-plan"]')`), false, '计划关闭时不显示官方计划组件');
  await evaluate(`(() => { window.planPreviewInput=document.querySelector('[data-dts-part="preview-input"]'); })()`);
  await evaluate(`window.fixture.setPlan({active:true,pending:false})`);
  await new Promise(resolve => setTimeout(resolve, 50));
  assert.equal(await evaluate(`!!document.querySelector('[data-test="official-plan"]')`), true, '计划开启时由官方组件显示');
  assert.deepEqual(await previewPlaceholder(), {text:'计划输入框占位',label:'计划输入框占位'}, '计划模式应使用官方计划占位文案');
  await evaluate(`window.fixture.setPlan({active:false,pending:true})`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await previewPlaceholder(), {text:'计划输入框占位',label:'计划输入框占位'}, '计划待开启时使用计划占位');
  await evaluate(`window.fixture.setPlan({active:true,pending:true})`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await previewPlaceholder(), {text:'输入框占位',label:'输入框占位'}, '计划待关闭时使用普通占位');
  await evaluate(`window.fixture.setPlan(undefined)`);
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await previewPlaceholder(), {text:'输入框占位',label:'输入框占位'}, '计划投影尚不可用时使用普通占位');
  await evaluate(`window.fixture.setPlan({active:true,pending:false})`);
  await evaluate('window.fixture.clearSession()');
  await new Promise(resolve => setTimeout(resolve, 30));
  assert.deepEqual(await previewPlaceholder(), {text:'输入框占位',label:'输入框占位'}, '主会话释放后不沿用旧计划模式');
  await evaluate('window.fixture.restoreSession()');
  await new Promise(resolve => setTimeout(resolve, 40));
  assert.deepEqual(await previewPlaceholder(), {text:'计划输入框占位',label:'计划输入框占位'}, '恢复主会话后读取当前计划模式');
  assert.equal(await evaluate(`window.planPreviewInput===document.querySelector('[data-dts-part="preview-input"]')`), true,
    '计划变化及会话释放恢复不得重建预览输入框');
  await evaluate(`window.fixture.setPlan({active:false,pending:false})`);
  await new Promise(resolve => setTimeout(resolve, 30));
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
  assert.deepEqual(await evaluate(`(() => {function row(label) {return document.querySelector('input[type="text"][aria-label="'+label+'"]').closest('.dts-card__field').getBoundingClientRect();}
    const base=[row('颜色 浅色 起始色'),row('颜色 深色 起始色')], effect=[row('动效配色 浅色 起始色'),row('动效配色 深色 起始色')];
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

  // 指针捕获丢失、窗口失焦和菜单关闭都必须取消草稿，后续拖动仍可用。
  for (const interruption of ['lostpointercapture', 'blur', 'menu']) {
    await mouse('mousePressed', previewOtherX, previewCancelRect.y, 1);
    assert.notEqual(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewInitial);
    if (interruption === 'lostpointercapture') {
      await evaluate(`document.querySelector('[data-dts-part="preview-range"]').dispatchEvent(new PointerEvent('lostpointercapture',{bubbles:true,pointerId:1}))`);
    } else if (interruption === 'blur') {
      await evaluate(`window.dispatchEvent(new Event('blur'))`);
    } else {
      await evaluate(`document.querySelector('[data-dts-part="preview-seat"]').click()`);
    }
    await mouse('mouseReleased', previewOtherX, previewCancelRect.y, 0);
    await new Promise(resolve => setTimeout(resolve, 30));
    assert.equal(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewInitial,
      `${interruption} 应恢复预览拖动前的档位`);
    if (interruption === 'menu') await evaluate(`document.querySelector('[data-dts-part="preview-seat"]').click()`);
  }
  await mouse('mousePressed', previewOtherX, previewCancelRect.y, 1);
  await mouse('mouseReleased', previewInitial === 0 ? previewCancelRect.left+15 : previewCancelRect.right-15, previewCancelRect.y, 0);
  assert.equal(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewInitial,
    '预览松手时应使用最终坐标');
  await mouse('mousePressed', previewOtherX, previewCancelRect.y, 1);
  await evaluate(`document.querySelector('[data-dts-key="sliderOn"] [role="switch"]').click()`);
  await mouse('mouseReleased', previewOtherX, previewCancelRect.y, 0);
  await evaluate(`document.querySelector('[data-dts-key="sliderOn"] [role="switch"]').click()`);
  await new Promise(resolve => setTimeout(resolve, 40));
  assert.equal(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewInitial,
    '拖动中关闭并重新开启滑杆应恢复原档位');
  await mouse('mousePressed', previewOtherX, previewCancelRect.y, 1);
  await evaluate(`document.querySelector('[aria-label="档位滑杆 拖动方式"] button:last-child').click()`);
  await mouse('mouseReleased', previewOtherX, previewCancelRect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 40));
  assert.equal(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewInitial,
    '拖动中切换方式应恢复原档位');
  // 捕获失败时仍在窗口上接收移动与松手，且忽略其他指针。
  await evaluate(`document.querySelector('[data-dts-part="preview-range"]').setPointerCapture=()=>{throw Error('unavailable')}`);
  await mouse('mousePressed', previewOtherX, previewCancelRect.y, 1);
  const previewMoved = await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`);
  await evaluate(`window.dispatchEvent(new PointerEvent('pointermove',{pointerId:2,clientX:${previewCancelRect.right-15}}))`);
  assert.equal(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewMoved,
    '其他指针不得改变预览拖动');
  await evaluate(`window.dispatchEvent(new PointerEvent('pointerup',{pointerId:1,clientX:${previewInitial === 0 ? previewCancelRect.left+15 : previewCancelRect.right-15}}))`);
  await mouse('mouseReleased', previewOtherX, previewCancelRect.y, 0);
  assert.equal(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), previewInitial,
    '预览捕获失败时窗口松手应使用最终坐标');
  await evaluate(`delete document.querySelector('[data-dts-part="preview-range"]').setPointerCapture`);

  // 预览草稿与会话保存分离，拖动中以像素验证圆钮和填充。
  await evaluate(`(() => {window.previewBefore = {root:document.querySelector('[data-dts-part="preview"]'),
    input:document.querySelector('[data-dts-part="preview-input"]')};
    window.previewBefore.input.innerText='保留预览文字'; window.previewBefore.input.dispatchEvent(new InputEvent('input',{bubbles:true}));})()`);
  await evaluate(`document.querySelector('[aria-label="档位滑杆 拖动方式"] button:last-child').click()`);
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
  assert.equal(await evaluate(`window.previewBefore.root === document.querySelector('[data-dts-part="preview"]') &&
    window.previewBefore.input === document.querySelector('[data-dts-part="preview-input"]') && window.previewBefore.input.innerText === '保留预览文字'`), true,
    '修改并保存设置时应保留整个预览、输入节点和输入内容');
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
  await mouse('mousePressed', previewRect.left + previewRect.width - 15, previewRect.y, 1);
  await mouse('mouseReleased', previewRect.left + previewRect.width - 15, previewRect.y, 0);
  await mouse('mousePressed', rect.right - 15, rect.y, 1);
  await mouse('mouseReleased', rect.right - 15, rect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 250));
  const indicatorStyles = await evaluate(`(() => {
    const read = selector => { const fill=document.querySelector(selector), style=getComputedStyle(fill);
      return { image:style.backgroundImage, color:style.backgroundColor, size:style.backgroundSize,
        height:fill.getBoundingClientRect().height }; };
    return { preview:read('[data-dts-part="preview-seat-think"] .dts-seat__meterFill'),
      session:read('#seat .dts-seat__meterFill') };
  })()`);
  assert.deepEqual(indicatorStyles.preview, indicatorStyles.session, '相同配色和最高档时，预览与会话指示条的实际样式应一致');
  await evaluate('window.fixture.setIndicator(false)');
  await new Promise(resolve => setTimeout(resolve, 40));
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="preview-seat-think"]') === null &&
    getComputedStyle(document.querySelector('#seat .dts-seat')).display === 'none'`), true, '关闭指示条时预览与会话均应隐藏');
  await evaluate('window.fixture.setIndicator(true)');
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(await evaluate(`!!document.querySelector('[data-dts-part="preview-seat-think"] .dts-seat__meterFill') &&
    getComputedStyle(document.querySelector('#seat .dts-seat')).display !== 'none'`), true, '重新开启后预览和会话均应恢复指示条');
  await mouse('mousePressed', previewRect.left+15, previewRect.y, 1);
  await mouse('mouseReleased', previewRect.left+15, previewRect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 160));
  assert.equal(await evaluate(`document.querySelector('[data-dts-part="preview-seat-think"] .dts-seat__meterFill').getBoundingClientRect().height`), 0,
    '预览指示条在 Off 档应清空');
  const callsBeforeReload = await evaluate('window.fixture.calls.length');
  await mouse('mousePressed', previewRect.left + 15, previewRect.y, 1);
  await evaluate('window.fixture.reloadPreview()');
  await mouse('mouseReleased', previewRect.left + 15, previewRect.y, 0);
  await new Promise(resolve => setTimeout(resolve, 100));
  assert.equal(await evaluate('window.fixture.calls.length'), callsBeforeReload, '预览拖动中卸载和重挂不得写入会话');
  assert.equal(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), 5,
    '预览重挂后应恢复可用的初始档位');
  const reloadedRect = await evaluate(`(() => {const r=document.querySelector('[data-dts-part="preview-range"]').getBoundingClientRect();return {x:r.left+15,y:r.top+r.height/2}})()`);
  await mouse('mousePressed', reloadedRect.x, reloadedRect.y, 1);
  await mouse('mouseReleased', reloadedRect.x, reloadedRect.y, 0);
  assert.equal(await evaluate(`Number(document.querySelector('[data-dts-part="preview-range"]').value)`), 0, '重新挂载后滑杆仍可操作');
  const rangeRect = await evaluate(`(() => {const r=document.querySelector('[data-dts-part="preview-range"]').getBoundingClientRect();return {x:r.right-15,y:r.top+r.height/2}})()`);
  await mouse('mousePressed', rangeRect.x, rangeRect.y, 1);
  await evaluate(`(() => {const input=document.querySelector('[data-dts-part="preview-count"] input');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'1');
    input.dispatchEvent(new Event('input',{bubbles:true})); input.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await mouse('mouseReleased', rangeRect.x, rangeRect.y, 0);
  assert.deepEqual(await evaluate(`(() => {const range=document.querySelector('[data-dts-part="preview-range"]');return [Number(range.max),Number(range.value)];})()`), [1, 1],
    '拖动中减少预览档位数应取消旧草稿并显示新范围的最高档');
  // 回归：拖动只改填充宽，不改气泡轨道宽与 duration/delay（否则气泡抽搐）。
  await evaluate("window.fixture.setBubbleMotion('follow')");
  await new Promise(resolve => setTimeout(resolve, 150));
  const flow = await evaluate(`(() => { const r=document.querySelector('.dts-range').getBoundingClientRect();
    return { left:r.left, right:r.right, y:r.top+r.height/2, track:document.querySelector('.dts-slider__track').getBoundingClientRect().width,
      bubbles:document.querySelectorAll('.dts-slider__bubble').length }; })()`);
  assert.ok(flow.bubbles > 0, '跟随模式拖动前应已挂载气泡');
  const flowSample = () => evaluate(`(() => { const bubble=document.querySelector('.dts-slider__bubble');
    return { fill:document.querySelector('.dts-slider__fill').getBoundingClientRect().width, lane:bubble.getBoundingClientRect().width,
      duration:getComputedStyle(bubble).animationDuration, delay:getComputedStyle(bubble).animationDelay,
      distance:document.querySelector('[data-dts-part="slider"]').style.getPropertyValue('--dts-bubble-distance') }; })()`);
  const flowX = fraction => flow.left + 14 + fraction * (flow.right - flow.left - 28);
  await mouse('mousePressed', flowX(0.5), flow.y, 1);
  const flowSamples = [await flowSample()];
  for (const fraction of [0.92, 0.58, 0.78, 0.63, 0.97, 0.52]) {
    await mouse('mouseMoved', flowX(fraction), flow.y, 1);
    await new Promise(resolve => setTimeout(resolve, 40));
    flowSamples.push(await flowSample());
  }
  await mouse('mouseReleased', flowX(0.52), flow.y, 0);
  await new Promise(resolve => setTimeout(resolve, 80));
  assert.ok(new Set(flowSamples.map(sample => Math.round(sample.fill))).size >= 5,
    `拖动期间填充层宽度应随指针连续变化: ${flowSamples.map(sample => Math.round(sample.fill)).join(',')}`);
  assert.ok(flowSamples.every(sample => Math.abs(sample.lane - flow.track) < 0.5),
    `气泡轨道宽应恒等于轨道宽（不随填充层伸缩）: ${flowSamples.map(sample => Math.round(sample.lane)).join(',')} / ${Math.round(flow.track)}`);
  assert.equal(new Set(flowSamples.map(sample => sample.duration)).size, 1,
    `拖动期间气泡 animation-duration 应恒定: ${flowSamples.map(sample => sample.duration).join(',')}`);
  assert.equal(new Set(flowSamples.map(sample => sample.delay)).size, 1,
    `拖动期间气泡 animation-delay 应恒定: ${flowSamples.map(sample => sample.delay).join(',')}`);
  assert.equal(new Set(flowSamples.map(sample => sample.distance)).size, 1, '拖动期间距离系数应恒定');

  // 低档递减：数量按显现阈值逐颗淡出、流速按 playbackRate 放慢；两个开关关掉即回到原有样式。
  await evaluate('window.fixture.setBubbleFlow()');
  await evaluate("window.fixture.setEffort('max')");
  await new Promise(resolve => setTimeout(resolve, 400));
  const fadeState = () => evaluate(`(() => { const root=document.querySelector('[data-dts-part="slider"]');
    const dots=[...root.querySelectorAll('.dts-slider__bubbleDot')].map(d => parseFloat(getComputedStyle(d).opacity));
    const anims=root.querySelector('.dts-slider__bubble').getAnimations();
    const raw = root.style.getPropertyValue('--dts-bubble-reveal');
    return { revealText: raw, reveal: raw ? parseFloat(raw) : 0, total: dots.length,
      visible: dots.filter(o => o > 0.99).length, hidden: dots.filter(o => o < 0.01).length,
      rate: anims.length ? anims[0].playbackRate : null }; })()`);
  const fadeTop = await fadeState();
  assert.ok(fadeTop.total > 0 && fadeTop.visible === fadeTop.total && Math.abs(fadeTop.rate - 1) < 1e-9 && Math.abs(fadeTop.reveal - 1) < 1e-3,
    `最高档应满数全速: ${JSON.stringify(fadeTop)}`);
  const fadeGeom = await evaluate(`(() => { const r=document.querySelector('.dts-range').getBoundingClientRect(); return { left:r.left, right:r.right, y:r.top+r.height/2 }; })()`);
  const fadeX = fraction => fadeGeom.left + 14 + fraction * (fadeGeom.right - fadeGeom.left - 28);
  await mouse('mousePressed', fadeX(0.5), fadeGeom.y, 1);
  await new Promise(resolve => setTimeout(resolve, 300));
  const fadeMid = await fadeState();
  assert.ok(Math.abs(fadeMid.reveal - 0.5) < 0.02 && Math.abs(fadeMid.rate - 0.25) < 0.02 &&
    fadeMid.visible < fadeMid.total && fadeMid.hidden > 0 && fadeMid.visible < fadeTop.visible,
    `拖到一半：进度 0.5、速率 0.25（p²）、部分气泡淡出: ${JSON.stringify(fadeMid)}`);
  await mouse('mouseMoved', fadeX(0.2), fadeGeom.y, 1);
  await new Promise(resolve => setTimeout(resolve, 300));
  const fadeLow = await fadeState();
  assert.ok(Math.abs(fadeLow.rate - 0.04) < 0.01 && fadeLow.visible < fadeMid.visible && fadeLow.hidden > fadeMid.hidden,
    `继续向左：速率 0.04、可见气泡更少: ${JSON.stringify(fadeLow)}`);
  await mouse('mouseReleased', fadeX(0.2), fadeGeom.y, 0);
  await new Promise(resolve => setTimeout(resolve, 350));
  const fadeSettled = await fadeState();
  assert.ok(Math.abs(fadeSettled.reveal) < 1e-3 && fadeSettled.rate === 0 && fadeSettled.hidden === fadeSettled.total,
    `松手落在阈值档位：进度 0、速率 0、全部淡出: ${JSON.stringify(fadeSettled)}`);
  await evaluate('window.fixture.setBubbleFlow({ countFade: false, speedFade: false })');
  await new Promise(resolve => setTimeout(resolve, 350));
  const fadeOff = await fadeState();
  assert.ok(fadeOff.revealText === '' && Math.abs(fadeOff.rate - 1) < 1e-9 && fadeOff.visible === fadeOff.total,
    `关掉两个开关回到原有样式：无显现变量、全速、全部可见: ${JSON.stringify(fadeOff)}`);
  // 吸附模式：填充层不跟随指针，但显现进度同样连续跟手，松手后按档位落位。
  await evaluate("window.fixture.setBubbleFlow({ speedFade: false }, 'snap')");
  await evaluate("window.fixture.setEffort('max')");
  await new Promise(resolve => setTimeout(resolve, 400));
  await mouse('mousePressed', fadeX(0.9), fadeGeom.y, 1);
  await mouse('mouseMoved', fadeX(0.45), fadeGeom.y, 1);
  await new Promise(resolve => setTimeout(resolve, 80));
  const snapFlow = await evaluate(`(() => { const root=document.querySelector('[data-dts-part="slider"]');
    return { following: root.hasAttribute('data-dts-following'), reveal: parseFloat(root.style.getPropertyValue('--dts-bubble-reveal')) }; })()`);
  assert.equal(snapFlow.following, false, '吸附模式填充层不跟随指针');
  assert.ok(Math.abs(snapFlow.reveal - 0.45) < 0.03, `吸附模式拖动中显现进度仍连续跟手: ${JSON.stringify(snapFlow)}`);
  await mouse('mouseReleased', fadeX(0.45), fadeGeom.y, 0);
  await new Promise(resolve => setTimeout(resolve, 350));
  const snapSettled = await fadeState();
  assert.ok(Math.abs(snapSettled.reveal - 0.5) < 1e-3, `吸附模式松手后进度按档位落位: ${JSON.stringify(snapSettled)}`);
  // 粒子帧率行与数量/阈值同款（名左值右、拖动条整行）；预览底栏：档位拖动条与保存按钮同排。
  const fpsLayout = await evaluate(`(() => { const fps=document.querySelector('input[aria-label="输入框 悬浮粒子 帧率"]'); if (!fps) return null;
    const row=fps.closest('.dts-card__rowCol'); const head=row.querySelector('.dts-card__rowHead'); const [label,value]=head.children;
    const l=label.getBoundingClientRect(), v=value.getBoundingClientRect(), f=fps.getBoundingClientRect();
    return { stacked: v.top < l.bottom && l.top < v.bottom && v.left > l.right, value: value.textContent, full: Math.abs(f.width - row.getBoundingClientRect().width) < 1 }; })()`);
  assert.deepEqual(fpsLayout, { stacked: true, value: '30 fps', full: true }, `帧率行应为名左值右、拖动条整行: ${JSON.stringify(fpsLayout)}`);
  const footerState = () => evaluate(`(() => { const count=document.querySelector('[data-dts-part="preview-count"]'), save=document.querySelector('.dts-card__save');
    if (!count || !save) return null; const a=count.getBoundingClientRect(), b=save.getBoundingClientRect(), f=count.closest('.dts-preview__footer').getBoundingClientRect();
    return { sameRow: a.top < b.bottom && b.top < a.bottom, saveRight: b.left > a.left + a.width / 2, flushRight: Math.abs(b.right - f.right) < 2,
      half: Math.abs(a.width / f.width - 0.5) < 0.02,
      discard: !!document.querySelector('.dts-card__discard'), width: Math.round(a.width) }; })()`);
  const footerClean = await footerState();
  assert.deepEqual(footerClean, { sameRow: true, saveRight: true, flushRight: true, half: true, discard: false, width: footerClean && footerClean.width },
    `预览档位拖动条应占一半并与保存按钮同排: ${JSON.stringify(footerClean)}`);
  await evaluate(`document.querySelector('[data-dts-key="sliderStops"] [role="switch"]').click()`);
  await new Promise(resolve => setTimeout(resolve, 120));
  const footerDirty = await footerState();
  assert.deepEqual(footerDirty, { sameRow: true, saveRight: true, flushRight: true, half: true, discard: true, width: footerClean.width },
    `出现放弃按钮后拖动条宽度不应变化: ${JSON.stringify(footerDirty)}`);
  await evaluate(`document.querySelector('.dts-card__discard').click()`);

  // ── 粘顶偏移（sticky-top.js）：模拟 0.4 钉住顶栏与 0.3 无栏两形态 ──
  // 视口临时放大到 800px 高：默认 600px 视口会命中矮屏兜底（预览转 relative 不粘顶）
  await call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await evaluate(`(() => { document.querySelector('#preview').style.cssText = 'height:420px;overflow-y:auto'; })()`);
  await evaluate('window.fixture.reloadPreview()');
  await new Promise(resolve => setTimeout(resolve, 120));
  // 顶栏在挂载后插入（createRoot 会清空容器既有子节点；真实宿主里官方顶栏先于卡片存在）
  await evaluate(`(() => {
    const host = document.querySelector('#preview');
    const bar = document.createElement('div');
    bar.id = 'sticky-bar'; bar.style.cssText = 'position:sticky;top:0;z-index:5;height:42px;background:#dce';
    host.insertBefore(bar, host.firstChild);
  })()`);
  await new Promise(resolve => setTimeout(resolve, 50));
  await evaluate(`document.querySelector('#preview').scrollTop = 300`);
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.dts-card')).getPropertyValue('--dts-sticky-top')`), '42px',
    '顶栏钉住时应测得 42px 粘顶偏移');
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.dts-preview')).top`), '42px',
    '预览的 sticky top 应使用测得的偏移');
  assert.ok(await evaluate(`(() => { const host = document.querySelector('#preview');
    const preview = document.querySelector('.dts-preview').getBoundingClientRect();
    const wrap = host.getBoundingClientRect();
    return Math.abs(preview.top - (wrap.top + 42)) <= 2; })()`),
    '滚动后预览应钉在顶栏之下（滚动口顶 + 42px）');
  await evaluate(`document.querySelector('#sticky-bar').remove()`);
  await evaluate(`document.querySelector('#preview').scrollTop = 400`);
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.dts-card')).getPropertyValue('--dts-sticky-top')`), '0px',
    '移除顶栏后偏移应回到 0（0.3 无栏形态）');
  assert.ok(await evaluate(`(() => { const host = document.querySelector('#preview');
    const preview = document.querySelector('.dts-preview').getBoundingClientRect();
    const wrap = host.getBoundingClientRect();
    return Math.abs(preview.top - wrap.top) <= 2; })()`),
    '无栏时预览应钉在滚动口顶部（整页参照的旧行为）');
  await evaluate(`document.querySelector('#preview').style.cssText = ''`);
  await evaluate('window.fixture.reloadPreview()');
  await new Promise(resolve => setTimeout(resolve, 100));
  await call('Emulation.clearDeviceMetricsOverride');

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
  assert.equal(await evaluate(`document.querySelectorAll('[data-dts-seat-order], [data-dts-seat-part], [data-dts-seat-prefix]').length`), 0, '卸载应清除排序标记');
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
