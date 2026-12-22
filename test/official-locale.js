// 宿主词典桩；插件专属词汇沿用测试中的中文键。
const dictionaries = {
  conversation: { 'placeholder.default': '输入框占位', 'placeholder.plan': '计划输入框占位', 'input.commands': '添加文件或调用指令', 'input.send': '发送消息' },
  'settings.models': { modelReasoningLevel: '档位', modelName: '显示名称' },
  model: { 'trigger.loading': '模型加载中', 'trigger.fallback': '请选择模型', 'menu.effort': '推理等级', 'effort.providerDefault': '默认档位' },
  common: { save: '保存' },
  'settings.agentLoop': { reset: '恢复默认' },
  'schedule.manager': { 'rule.cancel': '放弃' },
  fileActions: { 'menu.saved': '已保存' },
  settings: { 'developerTools.error': '保存失败，请重试' },
  'settings.theme': { 'fontFamily.placeholder': '默认', 'appearance.title': '外观', 'appearance.light': '浅色', 'appearance.dark': '深色', 'appearance.system': '跟随系统' },
};
export const officialLocale = {
  register() {},
  bind(namespace) { return (key, params) => {
    const text = dictionaries[namespace]?.[key] ?? key;
    return params ? text.replace(/\{(\w+)\}/g, (_, name) => params[name] ?? '') : text;
  }; },
};
export function bindOfficialLocale(plugin) {
  plugin.apply({ locale: officialLocale, slots: { inject() {} } });
  return plugin;
}
