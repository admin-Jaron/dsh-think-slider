/** The host uses CSS Modules. Read the active sheet rather than fixing
 * a generated hash; reject incomplete or ambiguous mappings. */
function sheetClasses(doc, owner, filename, required) {
  if (!doc || typeof doc.querySelectorAll !== "function") return null;
  var sheets = doc.querySelectorAll('style[data-plugin="' + owner + '"][data-path]');
  for (var i = 0; i < sheets.length; i += 1) {
    var path = sheets[i].getAttribute("data-path") || "";
    if (path !== filename && !path.endsWith("/" + filename)) continue;
    var groups = Object.create(null);
    var pattern = /\.((?:\\[0-9a-fA-F]{1,6}\s?|\\.|[a-zA-Z0-9_-])+)/g;
    var match;
    while ((match = pattern.exec(sheets[i].textContent || ""))) {
      var name = match[1].replace(/\\([0-9a-fA-F]{1,6})\s?|\\(.)/g, function (_, hex, character) {
        var code = hex ? parseInt(hex, 16) : 0;
        return hex ? (code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "\ufffd") : character;
      });
      var split = name.lastIndexOf("_");
      if (split < 1) continue;
      var prefix = name.slice(0, split);
      (groups[prefix] || (groups[prefix] = Object.create(null)))[name.slice(split + 1)] = name;
    }
    var candidates = Object.keys(groups).filter(function (prefix) {
      return required.every(function (key) { return !!groups[prefix][key]; });
    });
    if (candidates.length === 1) return groups[candidates[0]];
  }
  return null;
}

function modelPreviewClasses(doc) {
  return sheetClasses(doc, "@deepseek-ai/dsh-client-ui-model-selection", "ModelSelect.module.css",
    ["menu", "settingsMenu", "trigger", "triggerLabel", "cell", "cellLabel", "cellValue"]);
}
function modelOrderClasses(doc) {
  return sheetClasses(doc, "@deepseek-ai/dsh-client-ui-settings-models", "ModelsSection.module.css",
    ["modelEntry", "modelRow", "modelSummary", "modelSummaryId", "modelGrip"]);
}
function composerPreviewClasses(doc) {
  return sheetClasses(doc, "@deepseek-ai/dsh-client-ui-conversation", "InputBar.module.css",
    ["card", "scroll", "grow", "input", "placeholder", "row", "tools", "modes", "trailing", "add", "primary"]);
}
export { modelPreviewClasses, modelOrderClasses, composerPreviewClasses };
