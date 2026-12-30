window.__ModuleLoader__.load({
  id: "dsh-think-slider",
  factory: function (require) {
    var module = { exports: {} };
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/entry.js
var entry_exports = {};
__export(entry_exports, {
  __internals: () => __internals,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(entry_exports);

// src/client/wiring.js
var Cordis = __toESM(require("@deepseek-ai/cordis"), 1);
var React14 = __toESM(require("react"), 1);

// src/client/prologue.js
var PACKAGE_ID = "dsh-think-slider";
var SLOT_NAME = "conversation.input.right";
var ENTRY_ID = PACKAGE_ID;
var ENTRY_ORDER = 46;
var ROW_PADDING_BLOCK = "10px";
var COMMIT_DEADLINE_MS = 1e4;
var RETRY_DELAYS = [60, 240, 540, 960, 1500, 3e3];
var THUMB_W_PX = 28;
var STOP_INSET_PX = 14;
var PARTICLE_FADE_MS = 444;
var AMBIENCE_MS = 1040;
var AMBIENCE_EASE = AMBIENCE_MS + "ms ease";
var AMBIENCE_BEZIER = AMBIENCE_MS + "ms cubic-bezier(0.45,0,0.55,1)";
var HOST_DARK_ATTR = "data-ds-dark-theme";
function readBodyDark(doc) {
  try {
    var body = doc && doc.body ? doc.body : typeof document !== "undefined" ? document.body : null;
    return body ? body.getAttribute(HOST_DARK_ATTR) !== null : false;
  } catch (error) {
    return false;
  }
}

// src/client/i18n.js
var LOCALE_NS = PACKAGE_ID;
var DICT_EN = {
  "\u8D77\u59CB\u8272": "Start color",
  "\u7ED3\u675F\u8272": "End color",
  "\u663E\u793A\u987A\u5E8F": "Display order",
  "\u62D6\u52A8\u65B9\u5F0F": "Drag behavior",
  "\u9010\u6863\u5438\u9644": "Snap to levels",
  "\u8DDF\u968F\u6307\u9488": "Follow pointer",
  "\u9ED8\u8BA4": "Default",
  "\u6837\u5F0F\u9884\u8BBE": "Style preset",
  "\u6A21\u578B\u9009\u62E9\u5668": "Model selector",
  "\u989C\u8272": "Colors",
  "\u6863\u4F4D\u6587\u5B57": "Effort text",
  "\u6E10\u53D8\u8272\u5F69\u7A7A\u95F4": "Gradient color space",
  "\u60AC\u6D6E\u7C92\u5B50": "Floating particles",
  "\u5E27\u7387": "Frame rate",
  "\u63CF\u8FB9": "Outline",
  "\u9AD8\u901F": "High speed",
  "\u6D41\u52A8\u65B9\u5F0F": "Flow style",
  "\u5E73\u7F13": "Calm",
  "\u6D3B\u8DC3": "Lively",
  "\u8F93\u5165\u6846": "Composer",
  "\u8F89\u5149": "Glow",
  "\u52A8\u6548\u914D\u8272": "Effect colors",
  "\u60AC\u505C\u653E\u5927": "Grow on hover",
  "\u6863\u4F4D\u5706\u70B9": "Level dots",
  "{level}\u6307\u793A\u6761": "{level} indicator",
  "\u8DDF\u968F\u6863\u4F4D": "Follow level",
  "\u9010\u6863\u53D8\u8272": "By level",
  "\u6863\u4F4D\u52A8\u6548": "Level effect",
  "\u56FA\u5B9A": "Fixed",
  "\u6E10\u53D8": "Gradient",
  "\u6863\u4F4D\u6ED1\u6746": "Level slider",
  "\u6863\u4F4D\u5207\u6362\u5931\u8D25": "Level change failed",
  "\u6863\u4F4D\u5207\u6362\u8D85\u65F6\uFF0C\u5BBF\u4E3B\u672A\u56DE\u62A5\u7ED3\u679C\uFF08\u5DF2\u56DE\u6EDA\u663E\u793A\uFF09": "Level change timed out; display rolled back",
  "\u6A21\u578B\u76EE\u5F55\u5C1A\u672A\u5C31\u7EEA\uFF0C\u65E0\u6CD5\u5199\u5165\u6863\u4F4D": "Model directory not ready; level not written",
  "\u6A21\u578B\u76EE\u5F55\u4E0D\u53EF\u7528\uFF0C\u6863\u4F4D\u672A\u5199\u5165": "Model directory unavailable; level not written",
  "\u6570\u91CF": "Count",
  "\u901F\u5EA6": "Speed",
  "\u9608\u503C": "Threshold",
  "\u4F4E\u6863\u51CF\u5C11\u6C14\u6CE1": "Fewer bubbles at lower levels",
  "\u4F4E\u6863\u964D\u4F4E\u901F\u5EA6": "Slower flow at lower levels",
  "\u914D\u8272": "Colors",
  "\u8272\u5BF9": "Color pair"
};
var DICT_JA = {
  "\u8D77\u59CB\u8272": "\u958B\u59CB\u8272",
  "\u7ED3\u675F\u8272": "\u7D42\u4E86\u8272",
  "\u663E\u793A\u987A\u5E8F": "\u8868\u793A\u9806",
  "\u62D6\u52A8\u65B9\u5F0F": "\u30C9\u30E9\u30C3\u30B0\u65B9\u5F0F",
  "\u9010\u6863\u5438\u9644": "\u6BB5\u968E\u306B\u5438\u7740",
  "\u8DDF\u968F\u6307\u9488": "\u30DD\u30A4\u30F3\u30BF\u30FC\u306B\u8FFD\u5F93",
  "\u9ED8\u8BA4": "\u30C7\u30D5\u30A9\u30EB\u30C8",
  "\u6837\u5F0F\u9884\u8BBE": "\u30B9\u30BF\u30A4\u30EB\u30D7\u30EA\u30BB\u30C3\u30C8",
  "\u6A21\u578B\u9009\u62E9\u5668": "\u30E2\u30C7\u30EB\u30BB\u30EC\u30AF\u30BF\u30FC",
  "\u989C\u8272": "\u30AB\u30E9\u30FC",
  "\u6863\u4F4D\u6587\u5B57": "\u30EC\u30D9\u30EB\u6587\u5B57",
  "\u6E10\u53D8\u8272\u5F69\u7A7A\u95F4": "\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3\u8272\u7A7A\u9593",
  "\u60AC\u6D6E\u7C92\u5B50": "\u6D6E\u904A\u7C92\u5B50",
  "\u5E27\u7387": "\u30D5\u30EC\u30FC\u30E0\u30EC\u30FC\u30C8",
  "\u63CF\u8FB9": "\u30A2\u30A6\u30C8\u30E9\u30A4\u30F3",
  "\u9AD8\u901F": "\u9AD8\u901F",
  "\u6D41\u52A8\u65B9\u5F0F": "\u6D41\u308C\u65B9",
  "\u5E73\u7F13": "\u7A4F\u3084\u304B",
  "\u6D3B\u8DC3": "\u6D3B\u767A",
  "\u8F93\u5165\u6846": "\u5165\u529B\u6B04",
  "\u8F89\u5149": "\u30B0\u30ED\u30FC",
  "\u52A8\u6548\u914D\u8272": "\u30A8\u30D5\u30A7\u30AF\u30C8\u306E\u8272",
  "\u60AC\u505C\u653E\u5927": "\u30DB\u30D0\u30FC\u3067\u62E1\u5927",
  "\u6863\u4F4D\u5706\u70B9": "\u30EC\u30D9\u30EB\u30C9\u30C3\u30C8",
  "{level}\u6307\u793A\u6761": "{level}\u30A4\u30F3\u30B8\u30B1\u30FC\u30BF\u30FC",
  "\u8DDF\u968F\u6863\u4F4D": "\u30EC\u30D9\u30EB\u306B\u9023\u52D5",
  "\u9010\u6863\u53D8\u8272": "\u30EC\u30D9\u30EB\u5225",
  "\u6863\u4F4D\u52A8\u6548": "\u30EC\u30D9\u30EB\u30A8\u30D5\u30A7\u30AF\u30C8",
  "\u56FA\u5B9A": "\u56FA\u5B9A",
  "\u6E10\u53D8": "\u30B0\u30E9\u30C7\u30FC\u30B7\u30E7\u30F3",
  "\u6863\u4F4D\u6ED1\u6746": "\u30EC\u30D9\u30EB\u30B9\u30E9\u30A4\u30C0\u30FC",
  "\u6863\u4F4D\u5207\u6362\u5931\u8D25": "\u30EC\u30D9\u30EB\u5207\u66FF\u306B\u5931\u6557\u3057\u307E\u3057\u305F",
  "\u6863\u4F4D\u5207\u6362\u8D85\u65F6\uFF0C\u5BBF\u4E3B\u672A\u56DE\u62A5\u7ED3\u679C\uFF08\u5DF2\u56DE\u6EDA\u663E\u793A\uFF09": "\u30EC\u30D9\u30EB\u5207\u66FF\u304C\u30BF\u30A4\u30E0\u30A2\u30A6\u30C8\u3057\u307E\u3057\u305F\uFF08\u8868\u793A\u3092\u30ED\u30FC\u30EB\u30D0\u30C3\u30AF\uFF09",
  "\u6A21\u578B\u76EE\u5F55\u5C1A\u672A\u5C31\u7EEA\uFF0C\u65E0\u6CD5\u5199\u5165\u6863\u4F4D": "\u30E2\u30C7\u30EB\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u304C\u672A\u6E96\u5099\u306E\u305F\u3081\u3001\u30EC\u30D9\u30EB\u3092\u66F8\u304D\u8FBC\u3081\u307E\u305B\u3093",
  "\u6A21\u578B\u76EE\u5F55\u4E0D\u53EF\u7528\uFF0C\u6863\u4F4D\u672A\u5199\u5165": "\u30E2\u30C7\u30EB\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u304C\u5229\u7528\u4E0D\u53EF\u306E\u305F\u3081\u3001\u30EC\u30D9\u30EB\u306F\u672A\u66F8\u304D\u8FBC\u307F",
  "\u6570\u91CF": "\u6570\u91CF",
  "\u901F\u5EA6": "\u901F\u5EA6",
  "\u9608\u503C": "\u95BE\u5024",
  "\u4F4E\u6863\u51CF\u5C11\u6C14\u6CE1": "\u4F4E\u30EC\u30D9\u30EB\u3067\u6C17\u6CE1\u3092\u6E1B\u3089\u3059",
  "\u4F4E\u6863\u964D\u4F4E\u901F\u5EA6": "\u4F4E\u30EC\u30D9\u30EB\u3067\u901F\u5EA6\u3092\u4E0B\u3052\u308B",
  "\u914D\u8272": "\u914D\u8272",
  "\u8272\u5BF9": "\u8272\u306E\u7D44\u307F\u5408\u308F\u305B"
};
var DICT_ES = {
  "\u8D77\u59CB\u8272": "Color inicial",
  "\u7ED3\u675F\u8272": "Color final",
  "\u663E\u793A\u987A\u5E8F": "Orden de visualizaci\xF3n",
  "\u62D6\u52A8\u65B9\u5F0F": "Modo de arrastre",
  "\u9010\u6863\u5438\u9644": "Ajustar a niveles",
  "\u8DDF\u968F\u6307\u9488": "Seguir el puntero",
  "\u9ED8\u8BA4": "Predeterminado",
  "\u6837\u5F0F\u9884\u8BBE": "Preajuste de estilo",
  "\u6A21\u578B\u9009\u62E9\u5668": "Selector de modelo",
  "\u989C\u8272": "Colores",
  "\u6863\u4F4D\u6587\u5B57": "Texto de nivel",
  "\u6E10\u53D8\u8272\u5F69\u7A7A\u95F4": "Espacio de color del degradado",
  "\u60AC\u6D6E\u7C92\u5B50": "Part\xEDculas flotantes",
  "\u5E27\u7387": "Frecuencia de fotogramas",
  "\u63CF\u8FB9": "Contorno",
  "\u9AD8\u901F": "Alta velocidad",
  "\u6D41\u52A8\u65B9\u5F0F": "Estilo de flujo",
  "\u5E73\u7F13": "Suave",
  "\u6D3B\u8DC3": "Animado",
  "\u8F93\u5165\u6846": "Cuadro de entrada",
  "\u8F89\u5149": "Resplandor",
  "\u52A8\u6548\u914D\u8272": "Colores del efecto",
  "\u60AC\u505C\u653E\u5927": "Ampliar al pasar el cursor",
  "\u6863\u4F4D\u5706\u70B9": "Puntos de nivel",
  "{level}\u6307\u793A\u6761": "Indicador de {level}",
  "\u8DDF\u968F\u6863\u4F4D": "Seg\xFAn el nivel",
  "\u9010\u6863\u53D8\u8272": "Por nivel",
  "\u6863\u4F4D\u52A8\u6548": "Efecto de nivel",
  "\u56FA\u5B9A": "Fijo",
  "\u6E10\u53D8": "Degradado",
  "\u6863\u4F4D\u6ED1\u6746": "Deslizador de nivel",
  "\u6863\u4F4D\u5207\u6362\u5931\u8D25": "Error al cambiar de nivel",
  "\u6863\u4F4D\u5207\u6362\u8D85\u65F6\uFF0C\u5BBF\u4E3B\u672A\u56DE\u62A5\u7ED3\u679C\uFF08\u5DF2\u56DE\u6EDA\u663E\u793A\uFF09": "El cambio de nivel agot\xF3 el tiempo; se revirti\xF3 la vista",
  "\u6A21\u578B\u76EE\u5F55\u5C1A\u672A\u5C31\u7EEA\uFF0C\u65E0\u6CD5\u5199\u5165\u6863\u4F4D": "Directorio de modelos no listo; nivel no escrito",
  "\u6A21\u578B\u76EE\u5F55\u4E0D\u53EF\u7528\uFF0C\u6863\u4F4D\u672A\u5199\u5165": "Directorio de modelos no disponible; nivel no escrito",
  "\u6570\u91CF": "Cantidad",
  "\u901F\u5EA6": "Velocidad",
  "\u9608\u503C": "Umbral",
  "\u4F4E\u6863\u51CF\u5C11\u6C14\u6CE1": "Menos burbujas en niveles bajos",
  "\u4F4E\u6863\u964D\u4F4E\u901F\u5EA6": "Flujo m\xE1s lento en niveles bajos",
  "\u914D\u8272": "Colores",
  "\u8272\u5BF9": "Par de colores"
};
var DICT_FR = {
  "\u8D77\u59CB\u8272": "Couleur de d\xE9but",
  "\u7ED3\u675F\u8272": "Couleur de fin",
  "\u663E\u793A\u987A\u5E8F": "Ordre d\u2019affichage",
  "\u62D6\u52A8\u65B9\u5F0F": "Mode de glissement",
  "\u9010\u6863\u5438\u9644": "Accrocher aux niveaux",
  "\u8DDF\u968F\u6307\u9488": "Suivre le pointeur",
  "\u9ED8\u8BA4": "Par d\xE9faut",
  "\u6837\u5F0F\u9884\u8BBE": "Pr\xE9r\xE9glage de style",
  "\u6A21\u578B\u9009\u62E9\u5668": "S\xE9lecteur de mod\xE8le",
  "\u989C\u8272": "Couleurs",
  "\u6863\u4F4D\u6587\u5B57": "Texte de niveau",
  "\u6E10\u53D8\u8272\u5F69\u7A7A\u95F4": "Espace colorim\xE9trique du d\xE9grad\xE9",
  "\u60AC\u6D6E\u7C92\u5B50": "Particules flottantes",
  "\u5E27\u7387": "Fr\xE9quence d\u2019images",
  "\u63CF\u8FB9": "Contour",
  "\u9AD8\u901F": "Haute vitesse",
  "\u6D41\u52A8\u65B9\u5F0F": "Style de mouvement",
  "\u5E73\u7F13": "Doux",
  "\u6D3B\u8DC3": "Anim\xE9",
  "\u8F93\u5165\u6846": "Zone de saisie",
  "\u8F89\u5149": "Lueur",
  "\u52A8\u6548\u914D\u8272": "Couleurs de l\u2019effet",
  "\u60AC\u505C\u653E\u5927": "Agrandir au survol",
  "\u6863\u4F4D\u5706\u70B9": "Points de niveau",
  "{level}\u6307\u793A\u6761": "Indicateur de {level}",
  "\u8DDF\u968F\u6863\u4F4D": "Selon le niveau",
  "\u9010\u6863\u53D8\u8272": "Par niveau",
  "\u6863\u4F4D\u52A8\u6548": "Effet de niveau",
  "\u56FA\u5B9A": "Fixe",
  "\u6E10\u53D8": "D\xE9grad\xE9",
  "\u6863\u4F4D\u6ED1\u6746": "Curseur de niveau",
  "\u6863\u4F4D\u5207\u6362\u5931\u8D25": "\xC9chec du changement de niveau",
  "\u6863\u4F4D\u5207\u6362\u8D85\u65F6\uFF0C\u5BBF\u4E3B\u672A\u56DE\u62A5\u7ED3\u679C\uFF08\u5DF2\u56DE\u6EDA\u663E\u793A\uFF09": "Changement de niveau expir\xE9 ; affichage r\xE9tabli",
  "\u6A21\u578B\u76EE\u5F55\u5C1A\u672A\u5C31\u7EEA\uFF0C\u65E0\u6CD5\u5199\u5165\u6863\u4F4D": "Annuaire de mod\xE8les non pr\xEAt ; niveau non \xE9crit",
  "\u6A21\u578B\u76EE\u5F55\u4E0D\u53EF\u7528\uFF0C\u6863\u4F4D\u672A\u5199\u5165": "Annuaire de mod\xE8les indisponible ; niveau non \xE9crit",
  "\u6570\u91CF": "Nombre",
  "\u901F\u5EA6": "Vitesse",
  "\u9608\u503C": "Seuil",
  "\u4F4E\u6863\u51CF\u5C11\u6C14\u6CE1": "Moins de bulles aux niveaux bas",
  "\u4F4E\u6863\u964D\u4F4E\u901F\u5EA6": "Flux plus lent aux niveaux bas",
  "\u914D\u8272": "Couleurs",
  "\u8272\u5BF9": "Paire de couleurs"
};
var DICT_DE = {
  "\u8D77\u59CB\u8272": "Startfarbe",
  "\u7ED3\u675F\u8272": "Endfarbe",
  "\u663E\u793A\u987A\u5E8F": "Anzeigereihenfolge",
  "\u62D6\u52A8\u65B9\u5F0F": "Ziehverhalten",
  "\u9010\u6863\u5438\u9644": "An Stufen einrasten",
  "\u8DDF\u968F\u6307\u9488": "Zeiger folgen",
  "\u9ED8\u8BA4": "Standard",
  "\u6837\u5F0F\u9884\u8BBE": "Stilvorlage",
  "\u6A21\u578B\u9009\u62E9\u5668": "Modellauswahl",
  "\u989C\u8272": "Farben",
  "\u6863\u4F4D\u6587\u5B57": "Stufentext",
  "\u6E10\u53D8\u8272\u5F69\u7A7A\u95F4": "Farbraum des Verlaufs",
  "\u60AC\u6D6E\u7C92\u5B50": "Schwebende Partikel",
  "\u5E27\u7387": "Bildrate",
  "\u63CF\u8FB9": "Umriss",
  "\u9AD8\u901F": "Hohe Geschwindigkeit",
  "\u6D41\u52A8\u65B9\u5F0F": "Bewegungsstil",
  "\u5E73\u7F13": "Ruhig",
  "\u6D3B\u8DC3": "Lebhaft",
  "\u8F93\u5165\u6846": "Eingabefeld",
  "\u8F89\u5149": "Gl\xFChen",
  "\u52A8\u6548\u914D\u8272": "Effektfarben",
  "\u60AC\u505C\u653E\u5927": "Beim Hover vergr\xF6\xDFern",
  "\u6863\u4F4D\u5706\u70B9": "Stufenpunkte",
  "{level}\u6307\u793A\u6761": "{level}-Anzeige",
  "\u8DDF\u968F\u6863\u4F4D": "Stufe folgen",
  "\u9010\u6863\u53D8\u8272": "Nach Stufe",
  "\u6863\u4F4D\u52A8\u6548": "Stufeneffekt",
  "\u56FA\u5B9A": "Fest",
  "\u6E10\u53D8": "Farbverlauf",
  "\u6863\u4F4D\u6ED1\u6746": "Stufenregler",
  "\u6863\u4F4D\u5207\u6362\u5931\u8D25": "Stufenwechsel fehlgeschlagen",
  "\u6863\u4F4D\u5207\u6362\u8D85\u65F6\uFF0C\u5BBF\u4E3B\u672A\u56DE\u62A5\u7ED3\u679C\uFF08\u5DF2\u56DE\u6EDA\u663E\u793A\uFF09": "Stufenwechsel-Timeout; Anzeige zur\xFCckgerollt",
  "\u6A21\u578B\u76EE\u5F55\u5C1A\u672A\u5C31\u7EEA\uFF0C\u65E0\u6CD5\u5199\u5165\u6863\u4F4D": "Modellverzeichnis nicht bereit; Stufe nicht geschrieben",
  "\u6A21\u578B\u76EE\u5F55\u4E0D\u53EF\u7528\uFF0C\u6863\u4F4D\u672A\u5199\u5165": "Modellverzeichnis nicht verf\xFCgbar; Stufe nicht geschrieben",
  "\u6570\u91CF": "Anzahl",
  "\u901F\u5EA6": "Geschwindigkeit",
  "\u9608\u503C": "Schwelle",
  "\u4F4E\u6863\u51CF\u5C11\u6C14\u6CE1": "Weniger Blasen auf niedrigen Stufen",
  "\u4F4E\u6863\u964D\u4F4E\u901F\u5EA6": "Langsamerer Fluss auf niedrigen Stufen",
  "\u914D\u8272": "Farben",
  "\u8272\u5BF9": "Farbpaar"
};
var DICT_RU = {
  "\u8D77\u59CB\u8272": "\u041D\u0430\u0447\u0430\u043B\u044C\u043D\u044B\u0439 \u0446\u0432\u0435\u0442",
  "\u7ED3\u675F\u8272": "\u041A\u043E\u043D\u0435\u0447\u043D\u044B\u0439 \u0446\u0432\u0435\u0442",
  "\u663E\u793A\u987A\u5E8F": "\u041F\u043E\u0440\u044F\u0434\u043E\u043A \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F",
  "\u62D6\u52A8\u65B9\u5F0F": "\u0420\u0435\u0436\u0438\u043C \u043F\u0435\u0440\u0435\u0442\u0430\u0441\u043A\u0438\u0432\u0430\u043D\u0438\u044F",
  "\u9010\u6863\u5438\u9644": "\u041F\u0440\u0438\u0432\u044F\u0437\u043A\u0430 \u043A \u0443\u0440\u043E\u0432\u043D\u044F\u043C",
  "\u8DDF\u968F\u6307\u9488": "\u0421\u043B\u0435\u0434\u043E\u0432\u0430\u0442\u044C \u0437\u0430 \u0443\u043A\u0430\u0437\u0430\u0442\u0435\u043B\u0435\u043C",
  "\u9ED8\u8BA4": "\u041F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E",
  "\u6837\u5F0F\u9884\u8BBE": "\u041F\u0440\u0435\u0441\u0435\u0442 \u0441\u0442\u0438\u043B\u044F",
  "\u6A21\u578B\u9009\u62E9\u5668": "\u0412\u044B\u0431\u043E\u0440 \u043C\u043E\u0434\u0435\u043B\u0438",
  "\u989C\u8272": "\u0426\u0432\u0435\u0442\u0430",
  "\u6863\u4F4D\u6587\u5B57": "\u0422\u0435\u043A\u0441\u0442 \u0443\u0440\u043E\u0432\u043D\u044F",
  "\u6E10\u53D8\u8272\u5F69\u7A7A\u95F4": "\u0426\u0432\u0435\u0442\u043E\u0432\u043E\u0435 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E \u0433\u0440\u0430\u0434\u0438\u0435\u043D\u0442\u0430",
  "\u60AC\u6D6E\u7C92\u5B50": "\u041F\u0430\u0440\u044F\u0449\u0438\u0435 \u0447\u0430\u0441\u0442\u0438\u0446\u044B",
  "\u5E27\u7387": "\u0427\u0430\u0441\u0442\u043E\u0442\u0430 \u043A\u0430\u0434\u0440\u043E\u0432",
  "\u63CF\u8FB9": "\u041E\u0431\u0432\u043E\u0434\u043A\u0430",
  "\u9AD8\u901F": "\u0412\u044B\u0441\u043E\u043A\u0430\u044F \u0441\u043A\u043E\u0440\u043E\u0441\u0442\u044C",
  "\u6D41\u52A8\u65B9\u5F0F": "\u0421\u0442\u0438\u043B\u044C \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u044F",
  "\u5E73\u7F13": "\u041F\u043B\u0430\u0432\u043D\u044B\u0439",
  "\u6D3B\u8DC3": "\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0439",
  "\u8F93\u5165\u6846": "\u041F\u043E\u043B\u0435 \u0432\u0432\u043E\u0434\u0430",
  "\u8F89\u5149": "\u0421\u0432\u0435\u0447\u0435\u043D\u0438\u0435",
  "\u52A8\u6548\u914D\u8272": "\u0426\u0432\u0435\u0442\u0430 \u044D\u0444\u0444\u0435\u043A\u0442\u0430",
  "\u60AC\u505C\u653E\u5927": "\u0423\u0432\u0435\u043B\u0438\u0447\u0435\u043D\u0438\u0435 \u043F\u0440\u0438 \u043D\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u0438",
  "\u6863\u4F4D\u5706\u70B9": "\u0422\u043E\u0447\u043A\u0438 \u0443\u0440\u043E\u0432\u043D\u0435\u0439",
  "{level}\u6307\u793A\u6761": "\u0418\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440: {level}",
  "\u8DDF\u968F\u6863\u4F4D": "\u041F\u043E \u0443\u0440\u043E\u0432\u043D\u044E",
  "\u9010\u6863\u53D8\u8272": "\u041F\u043E \u0443\u0440\u043E\u0432\u043D\u044E",
  "\u6863\u4F4D\u52A8\u6548": "\u042D\u0444\u0444\u0435\u043A\u0442 \u0443\u0440\u043E\u0432\u043D\u044F",
  "\u56FA\u5B9A": "\u0424\u0438\u043A\u0441\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0439",
  "\u6E10\u53D8": "\u0413\u0440\u0430\u0434\u0438\u0435\u043D\u0442",
  "\u6863\u4F4D\u6ED1\u6746": "\u041F\u043E\u043B\u0437\u0443\u043D\u043E\u043A \u0443\u0440\u043E\u0432\u043D\u044F",
  "\u6863\u4F4D\u5207\u6362\u5931\u8D25": "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043C\u0435\u043D\u0438\u0442\u044C \u0443\u0440\u043E\u0432\u0435\u043D\u044C",
  "\u6863\u4F4D\u5207\u6362\u8D85\u65F6\uFF0C\u5BBF\u4E3B\u672A\u56DE\u62A5\u7ED3\u679C\uFF08\u5DF2\u56DE\u6EDA\u663E\u793A\uFF09": "\u0418\u0441\u0442\u0435\u043A\u043B\u043E \u0432\u0440\u0435\u043C\u044F \u0441\u043C\u0435\u043D\u044B \u0443\u0440\u043E\u0432\u043D\u044F; \u043F\u043E\u043A\u0430\u0437 \u043E\u0442\u043A\u0430\u0442\u0435\u043D",
  "\u6A21\u578B\u76EE\u5F55\u5C1A\u672A\u5C31\u7EEA\uFF0C\u65E0\u6CD5\u5199\u5165\u6863\u4F4D": "\u041A\u0430\u0442\u0430\u043B\u043E\u0433 \u043C\u043E\u0434\u0435\u043B\u0435\u0439 \u043D\u0435 \u0433\u043E\u0442\u043E\u0432; \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043D",
  "\u6A21\u578B\u76EE\u5F55\u4E0D\u53EF\u7528\uFF0C\u6863\u4F4D\u672A\u5199\u5165": "\u041A\u0430\u0442\u0430\u043B\u043E\u0433 \u043C\u043E\u0434\u0435\u043B\u0435\u0439 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D; \u0443\u0440\u043E\u0432\u0435\u043D\u044C \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043D",
  "\u6570\u91CF": "\u041A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E",
  "\u901F\u5EA6": "\u0421\u043A\u043E\u0440\u043E\u0441\u0442\u044C",
  "\u9608\u503C": "\u041F\u043E\u0440\u043E\u0433",
  "\u4F4E\u6863\u51CF\u5C11\u6C14\u6CE1": "\u041C\u0435\u043D\u044C\u0448\u0435 \u043F\u0443\u0437\u044B\u0440\u044C\u043A\u043E\u0432 \u043D\u0430 \u043D\u0438\u0437\u043A\u0438\u0445 \u0443\u0440\u043E\u0432\u043D\u044F\u0445",
  "\u4F4E\u6863\u964D\u4F4E\u901F\u5EA6": "\u041C\u0435\u0434\u043B\u0435\u043D\u043D\u0435\u0435 \u043D\u0430 \u043D\u0438\u0437\u043A\u0438\u0445 \u0443\u0440\u043E\u0432\u043D\u044F\u0445",
  "\u914D\u8272": "\u0426\u0432\u0435\u0442\u0430",
  "\u8272\u5BF9": "\u041F\u0430\u0440\u0430 \u0446\u0432\u0435\u0442\u043E\u0432"
};
var DICT_PT = {
  "\u8D77\u59CB\u8272": "Cor inicial",
  "\u7ED3\u675F\u8272": "Cor final",
  "\u663E\u793A\u987A\u5E8F": "Ordem de exibi\xE7\xE3o",
  "\u62D6\u52A8\u65B9\u5F0F": "Modo de arraste",
  "\u9010\u6863\u5438\u9644": "Ajustar aos n\xEDveis",
  "\u8DDF\u968F\u6307\u9488": "Seguir o ponteiro",
  "\u9ED8\u8BA4": "Padr\xE3o",
  "\u6837\u5F0F\u9884\u8BBE": "Predefini\xE7\xE3o de estilo",
  "\u6A21\u578B\u9009\u62E9\u5668": "Seletor de modelo",
  "\u989C\u8272": "Cores",
  "\u6863\u4F4D\u6587\u5B57": "Texto de n\xEDvel",
  "\u6E10\u53D8\u8272\u5F69\u7A7A\u95F4": "Espa\xE7o de cor do degradado",
  "\u60AC\u6D6E\u7C92\u5B50": "Part\xEDculas flutuantes",
  "\u5E27\u7387": "Taxa de quadros",
  "\u63CF\u8FB9": "Contorno",
  "\u9AD8\u901F": "Alta velocidade",
  "\u6D41\u52A8\u65B9\u5F0F": "Estilo de fluxo",
  "\u5E73\u7F13": "Suave",
  "\u6D3B\u8DC3": "Animado",
  "\u8F93\u5165\u6846": "Campo de entrada",
  "\u8F89\u5149": "Brilho",
  "\u52A8\u6548\u914D\u8272": "Cores do efeito",
  "\u60AC\u505C\u653E\u5927": "Ampliar ao passar o cursor",
  "\u6863\u4F4D\u5706\u70B9": "Pontos de n\xEDvel",
  "{level}\u6307\u793A\u6761": "Indicador de {level}",
  "\u8DDF\u968F\u6863\u4F4D": "Seguir n\xEDvel",
  "\u9010\u6863\u53D8\u8272": "Por n\xEDvel",
  "\u6863\u4F4D\u52A8\u6548": "Efeito de n\xEDvel",
  "\u56FA\u5B9A": "Fixo",
  "\u6E10\u53D8": "Degrad\xEA",
  "\u6863\u4F4D\u6ED1\u6746": "Controle de n\xEDvel",
  "\u6863\u4F4D\u5207\u6362\u5931\u8D25": "Falha ao trocar de n\xEDvel",
  "\u6863\u4F4D\u5207\u6362\u8D85\u65F6\uFF0C\u5BBF\u4E3B\u672A\u56DE\u62A5\u7ED3\u679C\uFF08\u5DF2\u56DE\u6EDA\u663E\u793A\uFF09": "Troca de n\xEDvel expirou; exibi\xE7\xE3o revertida",
  "\u6A21\u578B\u76EE\u5F55\u5C1A\u672A\u5C31\u7EEA\uFF0C\u65E0\u6CD5\u5199\u5165\u6863\u4F4D": "Diret\xF3rio de modelos n\xE3o pronto; n\xEDvel n\xE3o gravado",
  "\u6A21\u578B\u76EE\u5F55\u4E0D\u53EF\u7528\uFF0C\u6863\u4F4D\u672A\u5199\u5165": "Diret\xF3rio de modelos indispon\xEDvel; n\xEDvel n\xE3o gravado",
  "\u6570\u91CF": "Quantidade",
  "\u901F\u5EA6": "Velocidade",
  "\u9608\u503C": "Limite",
  "\u4F4E\u6863\u51CF\u5C11\u6C14\u6CE1": "Menos bolhas em n\xEDveis baixos",
  "\u4F4E\u6863\u964D\u4F4E\u901F\u5EA6": "Fluxo mais lento em n\xEDveis baixos",
  "\u914D\u8272": "Cores",
  "\u8272\u5BF9": "Par de cores"
};
function identityDict(extra) {
  var out = {};
  for (var k in DICT_EN) {
    if (Object.prototype.hasOwnProperty.call(DICT_EN, k)) out[k] = k;
  }
  if (extra) {
    for (var k2 in extra) {
      if (Object.prototype.hasOwnProperty.call(extra, k2)) out[k2] = extra[k2];
    }
  }
  return out;
}
var DICTS = {
  zh: identityDict(null),
  en: DICT_EN,
  ja: identityDict(DICT_JA),
  es: identityDict(DICT_ES),
  fr: identityDict(DICT_FR),
  de: identityDict(DICT_DE),
  ru: identityDict(DICT_RU),
  pt: identityDict(DICT_PT)
};
var OFFICIAL_TERMS = {
  "\u8F93\u5165\u6846\u5360\u4F4D": ["conversation", "placeholder.default"],
  "\u8BA1\u5212\u8F93\u5165\u6846\u5360\u4F4D": ["conversation", "placeholder.plan"],
  "\u6DFB\u52A0\u6587\u4EF6\u6216\u8C03\u7528\u6307\u4EE4": ["conversation", "input.commands"],
  "\u53D1\u9001\u6D88\u606F": ["conversation", "input.send"],
  "\u6A21\u578B\u52A0\u8F7D\u4E2D": ["model", "trigger.loading"],
  "\u4FDD\u5B58": ["common", "save"],
  "\u6062\u590D\u9ED8\u8BA4": ["settings.agentLoop", "reset"],
  "\u653E\u5F03": ["schedule.manager", "rule.cancel"],
  "\u5DF2\u4FDD\u5B58": ["fileActions", "menu.saved"],
  "\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5": ["settings", "developerTools.error"],
  "\u8BF7\u9009\u62E9\u6A21\u578B": ["model", "trigger.fallback"],
  "\u601D\u8003\u6863\u4F4D": ["model", "menu.effort"],
  "\u6863\u4F4D": ["settings.models", "modelReasoningLevel"],
  "\u6A21\u578B\u540D\u79F0": ["settings.models", "modelName"],
  "\u9ED8\u8BA4\u6863\u4F4D": ["model", "effort.providerDefault"],
  "\u6D45\u8272": ["settings.theme", "appearance.light"],
  "\u6DF1\u8272": ["settings.theme", "appearance.dark"],
  "\u8DDF\u968F\u7CFB\u7EDF": ["settings.theme", "appearance.system"]
};
var localeService = null;
var boundT = null;
var langCache = null;
function detectLang() {
  if (langCache !== null) return langCache;
  var code = "zh";
  try {
    var raw = "";
    if (typeof document !== "undefined" && document.documentElement) {
      raw = document.documentElement.getAttribute("lang") || "";
    }
    if (!raw && typeof navigator !== "undefined" && navigator.language) raw = navigator.language;
    if (/^en/i.test(raw)) code = "en";
  } catch (error) {
  }
  langCache = code;
  return code;
}
function interpolate(template, params) {
  return String(template == null ? "" : template).replace(/\{(\w+)\}/g, function(_, k) {
    return params && params[k] !== void 0 ? String(params[k]) : "";
  });
}
function nsCandidates(ns) {
  if (ns.indexOf(".") < 0) return [ns];
  return [ns.split(".").join(":"), ns];
}
function fallbackT(key, params) {
  var lang = detectLang();
  var dict = DICTS[lang];
  if (!dict || !Object.prototype.hasOwnProperty.call(dict, key)) dict = DICTS.en;
  var value = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : key;
  return params ? interpolate(value, params) : value;
}
function t(key, params) {
  var term = OFFICIAL_TERMS[key];
  if (term) {
    try {
      if (localeService && typeof localeService.bind === "function") {
        var forms = nsCandidates(term[0]);
        for (var i = 0; i < forms.length; i += 1) {
          var official = localeService.bind(forms[i])(term[1], params);
          if (typeof official === "string" && official.length > 0 && official !== term[1]) return official;
        }
      }
    } catch (error) {
    }
    return term[1];
  }
  if (boundT !== null) {
    try {
      var value = boundT(key, params);
      if (typeof value === "string" && value.length > 0) return value;
    } catch (error) {
    }
  }
  return fallbackT(key, params);
}
function ariaOf() {
  var parts = [];
  for (var i = 0; i < arguments.length; i += 1) {
    if (arguments[i]) parts.push(t(arguments[i]));
  }
  return parts.join(" ");
}
function setLocaleService(value) {
  localeService = value;
}
function setBoundTranslation(value) {
  boundT = value;
}

// src/client/styles.js
function fourLayerGlow(glowVar) {
  return "0 0 3px color-mix(in srgb," + glowVar + " 1%,transparent),0 0 4px color-mix(in srgb," + glowVar + " 4%,transparent),0 0 6.8px color-mix(in srgb," + glowVar + " 15%,transparent),0 0 12px color-mix(in srgb," + glowVar + " 26%,transparent)";
}
function innerGlow(glowVar) {
  return "inset 0 0 24px color-mix(in srgb," + glowVar + " 3%,transparent)";
}
var FG_TINT_LIGHT_PCT = 26;
var FG_TINT_DARK_PCT = 30;
function fgTint(fallback, pct) {
  return "color-mix(in srgb,var(--dsw-alias-label-primary," + fallback + ") " + pct + "%,transparent)";
}
var SEAT_HOSTS = ":is(button,.dts-preview__seat)";
var AMBIENCE_HOSTS = ":is([data-composer-card],.dts-preview__composer)";
var PREVIEW_STAGE_SCOPE = ".dts-preview__stage";
var PREVIEW_DARK_SCOPE = ".dts-preview__stage[data-dts-appearance='dark']";
var CSS2 = [
  /* 主题令牌：ZCode 的语义色映射到 DSH 的 token；HS 描边/辉光沿用 ZCode 紫。
     四层辉光在使用元素上从独立辉光色按 1/4/15/26% 派生；
     themeVarDecls 分别设置描边与辉光色，暗色和预览局部外观自动跟随。 */
  ":root{--dts-blue:var(--dsw-alias-state-business-primary,#4d93f8);--dts-success:var(--dsw-alias-state-success-primary,#22c55e);--dts-fg-10:" + fgTint("#0f1115", 10) + ";--dts-fg-26:" + fgTint("#0f1115", FG_TINT_LIGHT_PCT) + ";--dts-max-grad:linear-gradient(270deg in oklch shorter hue,#a855f7 0%,#4d93f8 100%);--dts-seat-border:#6041ff;--dts-composer-border:#6041ff}",
  "body[" + HOST_DARK_ATTR + "]{--dts-seat-border:#b392ff;--dts-composer-border:#b392ff;--dts-fg-26:" + fgTint("#e8e9ec", FG_TINT_DARK_PCT) + "}",
  // 在实际使用元素组合辉光：CSS 变量在声明元素计算，根节点组合会锁定亮色。
  SEAT_HOSTS + "[data-dts-seat-glow='1']{--dts-seat-glow-shadow:" + fourLayerGlow("var(--dts-seat-glow,#6041ff)") + "}",
  AMBIENCE_HOSTS + "[data-dts-glow='1']{--dts-z-glow-shadow:" + fourLayerGlow("var(--dts-composer-glow,#6041ff)") + "," + innerGlow("var(--dts-composer-glow,#6041ff)") + "}",
  /* ── 模型选择器：档位指示条以及可选的描边和辉光 ── */
  ".dts-seat{display:inline-flex;align-items:center;gap:4px}",
  "[data-dts-seat-order]>*{order:4}",
  "[data-dts-seat-order]>[data-dts-seat-prefix]{order:0}",
  ["model", "effort", "meter"].map(function(a) {
    return ["model", "effort", "meter"].filter(function(b) {
      return a !== b;
    }).map(function(b) {
      var c = ["model", "effort", "meter"].filter(function(v) {
        return v !== a && v !== b;
      })[0];
      var selector = '[data-dts-seat-order="' + [a, b, c].join("-") + '"]>';
      return [a, b, c].map(function(part, index) {
        return selector + '[data-dts-seat-part="' + part + '"]{order:' + (index + 1) + "}";
      }).join("");
    }).join("");
  }).join(""),
  /* 选框描边/辉光组合态：box-shadow 不叠加（后写的整条赢），用组合选择器显式枚举三种状态；
     会话（button）与详情页预览席位经 SEAT_HOSTS 同一组规则 */
  SEAT_HOSTS + "[data-dts-seat='1']:not([data-dts-seat-glow='1']){box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff);transition:box-shadow " + AMBIENCE_EASE + "}",
  SEAT_HOSTS + "[data-dts-seat-glow='1']:not([data-dts-seat='1']){box-shadow:var(--dts-seat-glow-shadow);transition:box-shadow " + AMBIENCE_EASE + "}",
  SEAT_HOSTS + "[data-dts-seat='1'][data-dts-seat-glow='1']{box-shadow:inset 0 0 0 1px var(--dts-seat-border,#6041ff),var(--dts-seat-glow-shadow);transition:box-shadow " + AMBIENCE_EASE + "}",
  /* ── 菜单滑杆（composer-thought-slider 一比一）── */
  ".dts-inline{box-sizing:border-box;flex-basis:100%;width:100%;min-width:0;padding:0 2px}",
  ".dts-slider{position:relative;height:32px;width:100%;border-radius:9999px}",
  ".dts-slider[data-disabled='true']{opacity:0.5}",
  ".dts-slider:has(input:focus-visible){outline:2px solid var(--dsw-focus-ring-color,var(--dts-blue));outline-offset:2px}",
  ".dts-slider__visual{position:absolute;inset:0;pointer-events:none}",
  ".dts-slider__track{position:absolute;left:0;right:0;top:4px;height:24px;border-radius:9999px;overflow:hidden;background:var(--dts-fg-10);container-type:inline-size}",
  ".dts-slider__border{position:absolute;inset:0;border-radius:inherit;border:1px solid var(--dts-fg-10)}",
  /* 基础渐变与动效配色分层，通过透明度切换，避免跨档时直接跳色。 */
  ".dts-slider__fill{position:absolute;top:0;bottom:0;left:0;border-radius:9999px;overflow:hidden;background:var(--dts-success);transition:width 120ms ease-out,background-color 200ms ease-out}",
  /* 渐变按轨道全宽绘制，填充层负责裁剪；切档时不会把整条色谱挤进短填充段。 */
  ".dts-slider[data-dts-following] .dts-slider__fill{width:var(--dts-drag-width) !important;transition:background-color 200ms ease-out}",
  ".dts-slider[data-dts-following] .dts-slider__thumb{left:var(--dts-drag-left) !important;transition:none}",
  '.dts-slider__fill::before,.dts-slider__fill::after{content:"";position:absolute;top:0;bottom:0;left:0;width:100cqw;opacity:0;transition:opacity 200ms ease-out,background-color 200ms ease-out}',
  ".dts-slider__fill::before{background:var(--dts-base-grad,linear-gradient(270deg in oklch shorter hue,#2b7fff 0%,#1e8a3e 100%))}",
  ".dts-slider__fill::after{background:var(--dts-max-grad,linear-gradient(270deg in oklab,#ad46ff 0%,#2b7fff 100%))}",
  ".dts-slider__fill[data-effect-level='true']::after{background:var(--dts-effect-color)}",
  ".dts-slider__fill[data-overlay='true']::before,.dts-slider__fill[data-max='true']::after{opacity:1}",
  ".dts-slider__bubbles{position:absolute;inset:0;z-index:1}",
  /* 气泡轨道恒为整条轨道宽（100cqw），填充层只负责裁剪：不随填充宽伸缩，拖动时相位不跳。 */
  ".dts-slider__bubble{position:absolute;left:0;width:100cqw;opacity:0;animation:dts-bubble-flow linear infinite}",
  ".dts-slider__bubbleDot{display:block;border-radius:9999px;background:#fff;transition:opacity 200ms ease-out}",
  "@keyframes dts-bubble-flow{0%{transform:translateX(104%);opacity:0}15%,80%{opacity:0.4}100%{transform:translateX(-4%);opacity:0}}",
  ".dts-slider__stops{position:absolute;left:" + STOP_INSET_PX + "px;right:" + STOP_INSET_PX + "px;top:0;bottom:0;display:flex;align-items:center;justify-content:space-between}",
  ".dts-slider__stop{width:4px;height:4px;flex-shrink:0;border-radius:9999px;background:var(--dts-fg-26);transform:scale(1);transition:transform 120ms ease-out,opacity 120ms ease-out}",
  ".dts-slider__stop[data-filled='true']{background:#fff;opacity:0.3}",
  ".dts-slider__stop[data-hovered='true']{transform:scale(1.75);opacity:1}",
  ".dts-slider__thumb{position:absolute;top:2px;width:" + THUMB_W_PX + "px;height:" + THUMB_W_PX + "px;border-radius:9999px;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,0.12),0 0 0 0.5px rgba(0,0,0,0.06);transition:left 120ms ease-out}",
  /* 原生 range 透明覆盖：轨道/滑钮尺寸与可视层一致，首尾档位与点击坐标才对齐。
     拖拽由插件自己接管指针（preventDefault + setPointerCapture）——官方菜单行
     会吃掉/取消原生拖拽的默认行为， NATIVE range 在里面拖不动（实测教训）。 */
  ".dts-range{position:absolute;inset:0;margin:0;height:32px;width:100%;cursor:pointer;appearance:none;-webkit-appearance:none;background:transparent;outline:none;touch-action:none;user-select:none;-webkit-user-select:none}",
  ".dts-range[aria-disabled='true']{cursor:default}",
  ".dts-range::-webkit-slider-runnable-track{height:32px;background:transparent}",
  ".dts-range::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:" + THUMB_W_PX + "px;height:" + THUMB_W_PX + "px;margin-top:2px;border:0;border-radius:50%;background:transparent}",
  ".dts-range::-moz-range-track{height:32px;background:transparent}",
  ".dts-range::-moz-range-thumb{width:" + THUMB_W_PX + "px;height:" + THUMB_W_PX + "px;border:0;border-radius:50%;background:transparent}",
  ".dts-range::-moz-range-progress{background:transparent}",
  ".dts-error{margin-top:6px;font-size:11px;line-height:16px;color:var(--dsw-alias-state-error-primary,#e5484d)}",
  /* ── 席按钮迷你能量条（ComposerThoughtIndicator 的竖条）── */
  ".dts-seat__meter{position:relative;display:inline-block;width:4px;height:16px;overflow:hidden;border-radius:9999px;background:color-mix(in srgb,currentColor 10%,transparent);container-type:size;flex-shrink:0;margin:0;vertical-align:middle}",
  ".dts-seat__meterFill[data-dts-following]{height:var(--dts-meter-drag-height) !important;transition:background-color 200ms ease-out}",
  ".dts-seat__meterFill{position:absolute;bottom:0;left:0;width:100%;border-radius:9999px;height:var(--dts-meter-height,0%);background:var(--dts-meter-background,var(--dts-success));transition:height 120ms ease-out,background-color 200ms ease-out}",
  /* ── HS 输入框氛围（紫描边 + 四层辉光 + AMBIENCE_MS 的 cubic-bezier(0.45,0,0.55,1)）：
      描边与席位同款 inset 环（零布局），发丝线置 transparent（官方 cardWorkspaceTrigger
      同法），border-only 保留官方软阴影、辉光态整套替换；底色不覆盖。 ── */
  AMBIENCE_HOSTS + "[data-dts-backdrop='1']{--dsw-elevation-stroke-color:transparent !important}",
  AMBIENCE_HOSTS + "[data-dts-backdrop='1']:not([data-dts-glow='1']){box-shadow:var(--dsw-elevation-soft),inset 0 0 0 1px var(--dts-composer-border,#6041ff) !important;transition:box-shadow " + AMBIENCE_BEZIER + "}",
  AMBIENCE_HOSTS + "[data-dts-glow='1']:not([data-dts-backdrop='1']){box-shadow:var(--dts-z-glow-shadow) !important;transition:box-shadow " + AMBIENCE_BEZIER + "}",
  AMBIENCE_HOSTS + "[data-dts-backdrop='1'][data-dts-glow='1']{box-shadow:inset 0 0 0 1px var(--dts-composer-border,#6041ff),var(--dts-z-glow-shadow) !important;transition:box-shadow " + AMBIENCE_BEZIER + "}",
  /* ── 漂浮粒子层：ZCode 用 444ms 淡入淡出（highspeed-particle-layer；时长与 particles 的拆画布延迟同源共享 PARTICLE_FADE_MS）── */
  ".dts-canvas--particles{opacity:0;transition:opacity " + PARTICLE_FADE_MS + "ms cubic-bezier(0.45,0,0.55,1)}",
  /* ── 漂浮粒子画布：非宿主模式回退为固定定位；宿主模式见 --layer（内容之下）── */
  ".dts-canvas{position:fixed;z-index:60;pointer-events:none}",
  /* ZCode：扩散/粒子是壳内背景材质层（内容浮在上面），不是盖住内容的浮层。
     z-index:-1 + 宿主 isolation:isolate → 落在宿主底色之上、内容之下。 */
  ".dts-canvas--layer{position:absolute;left:0;top:0;z-index:-1;border-radius:inherit}",
  ".dts-canvas--layer--deep{z-index:-2}",
  /* 系统「减少动态效果」：气泡、弹性、描边/氛围过渡全部静止（ZCode 同款豁免清单；
     氛围宿主清单纯从 SEAT_HOSTS/AMBIENCE_HOSTS 派生——会话与预览一并覆盖。
     transition:none 带 !important：状态规则的组合选择器（含 :not）特异度更高，
     不加压不住——旧版这里从未真正静止过）。 */
  "@media (prefers-reduced-motion: reduce){.dts-slider__bubbles{display:none}.dts-slider__bubble{animation:none}.dts-slider__stop,.dts-slider__thumb,.dts-slider__fill,.dts-slider[data-dts-following] .dts-slider__fill,.dts-slider__fill::before,.dts-slider__fill::after,.dts-slider__bubbleDot,.dts-seat__meterFill,.dts-seat__meterFill[data-dts-following],.dts-canvas--particles{transition:none}" + SEAT_HOSTS + "[data-dts-seat='1']," + SEAT_HOSTS + "[data-dts-seat-glow='1']," + AMBIENCE_HOSTS + "[data-dts-backdrop='1']," + AMBIENCE_HOSTS + "[data-dts-glow='1']{transition:none !important}}",
  /* ── 设置面板（挂在 body 上，样式必须是全局的）── */
  ".dts-card{display:flex;flex-direction:column;gap:12px;min-width:0;font-family:var(--dsw-font-family,inherit);color:var(--dsw-alias-label-primary,#1b1c20)}",
  ".dts-card *,.dts-card *::before,.dts-card *::after{box-sizing:border-box}",
  ".dts-card__opt{display:flex;justify-content:space-between;gap:12px;align-items:center;min-width:0;min-height:28px;font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary,#1b1c20)}",
  ".dts-card__group .dts-card__group .dts-card__opt{font-size:12px}",
  ".dts-card__opt>span{min-width:0;overflow-wrap:anywhere;cursor:pointer}",
  ".dts-card__opt>button{flex-shrink:0}",
  ".dts-card__error{flex-basis:100%;text-align:right;font-size:12px;color:var(--dsw-alias-state-error-primary,#e5484d)}",
  ".dts-card__actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px;padding-top:4px}",
  ".dts-card__section{display:flex;flex-direction:column;gap:8px;min-width:0;padding:12px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill,transparent)}",
  ".dts-card__sectionTitle{font-weight:600;font-size:14px;color:var(--dsw-alias-label-primary,#1b1c20)}",
  ".dts-card__group{display:flex;flex-direction:column;gap:8px;min-width:0;padding:10px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-md,8px)}",
  ".dts-card__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px;min-width:0}",
  ".dts-card__inlineGrid,.dts-card__colorGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,125px),1fr));gap:8px 12px;align-items:center;min-width:0}",
  ".dts-card__colorGrid .dts-card__field{gap:4px}",
  ".dts-card__colorGrid--pairs{grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))}",
  ".dts-card__field{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;min-width:0;font-size:12px;font-weight:400}",
  ".dts-card__field > span:first-child{color:var(--dsw-alias-label-secondary,#667085)}",
  ".dts-card__colorPair{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:flex-end;min-width:0}",
  ".dts-card__color{width:100px;max-width:100%;flex:none}",
  ".dts-card__color input[type='text']{width:0;font-size:12px;font-variant-numeric:tabular-nums}",
  ".dts-card__color input[aria-invalid='true']{color:var(--dsw-alias-state-error-primary,#e5484d)}",
  ".dts-card__color .dts-card__swatch{box-sizing:border-box;width:16px;height:16px;padding:0;border:0;background:transparent;cursor:pointer}",
  ".dts-card__swatch::-webkit-color-swatch-wrapper{padding:0}",
  ".dts-card__swatch::-webkit-color-swatch{border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-sm,6px)}",
  ".dts-card__swatch::-moz-color-swatch{border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-sm,6px)}",
  ".dts-card__orderLayout{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0}",
  ".dts-card__orderTitle{flex:none;white-space:nowrap}",
  ".dts-card__order{display:flex;flex:1 1 200px;gap:4px;flex-wrap:wrap;min-width:0}",
  ".dts-card__order .dts-card__orderItem{position:relative;display:flex;flex:1 1 0;align-items:center;justify-content:center;min-width:0;min-height:28px;height:auto;padding:4px 3px;background:transparent;color:var(--dsw-alias-label-primary);font-family:inherit;font-weight:400;font-size:11px;line-height:1.3;white-space:normal;overflow-wrap:anywhere;text-align:center;touch-action:none;cursor:grab;user-select:none}",
  ".dts-card__order:not([data-plugin]) .dts-card__orderItem{border:0.5px solid var(--dsw-alias-border-l4,rgba(127,127,127,.22));border-radius:var(--dsw-radius-lg,8px)}",
  "@media (hover:hover){.dts-card__orderItem:hover{background:var(--dsw-alias-interactive-bg-hover)}}",
  ".dts-card__order .dts-card__orderItem[data-dragging]{cursor:grabbing;opacity:.5}",
  ".dts-card__orderGrip{position:absolute;left:2px;top:50%;z-index:1;display:inline-flex;transform:translateY(-50%);color:var(--dsw-alias-label-tertiary);opacity:0;pointer-events:none}",
  ".dts-card__orderItem:hover .dts-card__orderGrip,.dts-card__orderItem:focus-visible .dts-card__orderGrip,.dts-card__orderItem[data-dragging] .dts-card__orderGrip{opacity:1}",
  ".dts-card__orderItem .dts-card__orderRow,.dts-card__orderItem .dts-card__orderSummary{display:flex;flex:1;align-items:center;justify-content:center;min-width:0;min-height:0;padding:0}",
  ".dts-card__order .dts-card__orderItem[data-dts-order-item] .dts-card__orderSummary{cursor:inherit}",
  ".dts-card__orderItem .dts-card__orderSummary>span{min-width:0;font:inherit;line-height:inherit;white-space:normal;overflow-wrap:anywhere;text-align:center}",
  ".dts-card__segments{display:flex;flex:1 1 120px;gap:4px;min-width:0}",
  ".dts-card__segments>button{flex:1 1 0;min-width:0;padding:4px 3px;font-size:11px;line-height:1.3;white-space:normal;overflow-wrap:anywhere}",
  /* 数值行：标签 + 实时值一行在上，整行原生拖动条在下（轨道即边界，值跟手显示） */
  ".dts-card__rowCol{display:flex;flex-direction:column;gap:4px}",
  ".dts-card__rowHead{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;font-weight:400;color:var(--dsw-alias-label-secondary,#667085)}",
  ".dts-card__val{font-variant-numeric:tabular-nums;opacity:0.9}",
  /* 原生 range：宿主样式会重置 thumb 导致拖不动/看不见 → 显式补回 thumb + 轨道 */
  ".dts-card__range{width:100%;min-width:0;margin:2px 0;accent-color:var(--dsw-alias-brand-primary,#4d93f8)}",
  ".dts-card__range::-webkit-slider-runnable-track{height:4px;border-radius:9999px;background:rgba(127,127,127,0.30)}",
  ".dts-card__range::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:14px;height:14px;margin-top:-5px;border:0;border-radius:50%;background:var(--dsw-alias-brand-primary,#4d93f8);cursor:pointer}",
  ".dts-card__range::-moz-range-track{height:4px;border-radius:9999px;background:rgba(127,127,127,0.30)}",
  ".dts-card__range::-moz-range-thumb{width:14px;height:14px;border:0;border-radius:50%;background:var(--dsw-alias-brand-primary,#4d93f8);cursor:pointer}",
  ".dts-themeBtns{display:flex;flex-wrap:wrap;gap:8px}",
  ".dts-themeBtns>button{flex:1 1 120px;min-width:0}",
  /* top = 运行时父级粘顶偏移（sticky-top.js 写入卡根；0.3.x 无顶栏得 0，旧行为）。 */
  ".dts-preview{position:sticky;top:var(--dts-sticky-top,0px);z-index:6;display:flex;flex-direction:column;gap:10px;min-width:0;padding:14px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,0.22));border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill,var(--dsw-alias-bg-base,#fff));color:var(--dsw-alias-label-primary,#1b1c20)}",
  "@media (max-height:600px){.dts-preview{position:relative}}",
  /* 预览底栏：档位拖动条占一半、按钮靠右，放弃按钮出现与否不改变拖动条宽度；放不下时换行 */
  ".dts-preview__footer{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;min-width:0}",
  ".dts-preview__footer .dts-card__rowCol{flex:0 0 50%;min-width:0}",
  ".dts-preview__footer .dts-card__actions{flex:0 0 auto;max-width:100%;margin-left:auto;padding-top:0}",
  ".dts-preview__layers{position:absolute;inset:0;z-index:-1;border-radius:inherit;overflow:hidden;pointer-events:none}",
  ".dts-preview__stage{display:flex;flex-direction:column;min-width:0;color:var(--dsw-alias-label-primary)}",
  ".dts-preview__menuWrap{position:relative;z-index:2;display:flex;align-items:flex-end;justify-content:flex-end;flex-wrap:wrap;gap:8px;box-sizing:border-box;min-width:0;padding-bottom:8px;pointer-events:none}",
  ".dts-preview__menuWrap>*{pointer-events:auto}",
  ".dts-preview__composer{position:relative;isolation:isolate}",
  ".dts-preview__composer:not([data-dts-host-style]){display:flex;flex-direction:column;gap:12px;padding-top:8px;border-radius:var(--dsw-radius-panel,12px);background:var(--dsw-specific-input-major,var(--dsw-alias-bg-base,#fff));box-shadow:var(--dsw-elevation-soft)}",
  ".dts-preview__grow{position:relative}.dts-preview__input{min-height:36px;padding:4px 12px 0 14px}.dts-preview__placeholder{position:absolute;top:4px;left:14px;right:8px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-caption,#81858c)}",
  ".dts-preview__composerRow{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px 8px}.dts-preview__composerTools{display:flex;align-items:center;gap:8px;min-width:0}",
  ".dts-preview__add,.dts-preview__send{width:32px;height:32px;border:0;border-radius:50%;color:inherit}",
  ".dts-preview__appearance{display:flex;align-items:center;flex-wrap:wrap;gap:2px;min-width:0;max-width:100%;margin-right:auto}",
  ".dts-preview__appearance .dts-preview__appearanceChoice{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-module-platform);border:0.5px solid transparent}",
  "@media (hover:hover){.dts-preview__appearance .dts-preview__appearanceChoice:hover:not([aria-pressed='true']){background:var(--dsw-alias-interactive-bg-hover)}}",
  ".dts-preview__appearance .dts-preview__appearanceChoice[aria-pressed='true']{background:var(--dsw-alias-appearance-selected-fill);border-color:var(--dsw-alias-appearance-selected-border)}",
  ".dts-preview__menu:not([data-dts-host-style]){min-width:0;width:100%;padding:10px;box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary,#1b1c20)}",
  /* 官方菜单原本定位到会话按钮；预览内保留其宽度和外观，只解除弹层定位。 */
  ".dts-preview__menu[data-dts-host-style]{position:relative;inset:auto;flex-shrink:0;margin:0;min-width:0;max-width:100%;max-height:none}",
  ".dts-preview__menu:not([data-dts-host-style]){position:relative;left:0}",
  ".dts-preview__menuLabel{display:flex;justify-content:space-between;gap:8px;min-width:0;padding:0 2px 6px;font-size:12px;color:var(--dsw-alias-label-secondary,#667085)}",
  ".dts-preview__seat{align-self:flex-start}",
  /* 预览舞台的自有变量作用域：舞台外观（data-dts-appearance）不跟随宿主 body 亮暗，
     亮块常驻舞台、暗块由外观属性选择——fg 混色与 :root/body 同源（fgTint）；
     描边/渐变变量由 scopedThemeVarsCss 挂同一作用域（algorithms，同 selectors）。 */
  PREVIEW_STAGE_SCOPE + "{--dts-fg-10:" + fgTint("#0f1115", 10) + ";--dts-fg-26:" + fgTint("#0f1115", FG_TINT_LIGHT_PCT) + "}",
  PREVIEW_DARK_SCOPE + "{--dts-fg-26:" + fgTint("#e8e9ec", FG_TINT_DARK_PCT) + "}"
].join("\n");
function ensureStyleEl(find, css, prepare) {
  var style = find();
  if (style) {
    if (style.textContent !== css) style.textContent = css;
    return style;
  }
  style = document.createElement("style");
  if (prepare) prepare(style);
  style.textContent = css;
  (document.head || document.documentElement).appendChild(style);
  return style;
}
function installStyles() {
  try {
    if (typeof document === "undefined" || !document.head) return null;
    return ensureStyleEl(
      function() {
        return document.querySelector('style[data-plugin-css="' + PACKAGE_ID + '"]');
      },
      CSS2,
      function(style) {
        style.setAttribute("data-plugin-css", PACKAGE_ID);
      }
    );
  } catch (error) {
    return null;
  }
}

// src/client/validation.js
var BUBBLE_COUNT_MIN = 1;
var BUBBLE_COUNT_MAX = 48;
var BUBBLE_SPEED_MIN = 0.2;
var BUBBLE_SPEED_MAX = 4;
var BUBBLE_SPEED_STEP = 0.1;
var PARTICLE_FPS_MIN = 10;
var PARTICLE_FPS_MAX = 30;
function clampBubbleCount(value, fallback) {
  return typeof value === "number" && value > 0 ? clampNumber(Math.round(value), BUBBLE_COUNT_MIN, BUBBLE_COUNT_MAX) : fallback;
}
function clampBubbleSpeed(value, fallback) {
  if (typeof value !== "number" || Number.isNaN(value) || value <= 0) return fallback;
  var bounded = clampNumber(value, BUBBLE_SPEED_MIN, BUBBLE_SPEED_MAX);
  return Number((Math.round(bounded / BUBBLE_SPEED_STEP) * BUBBLE_SPEED_STEP).toFixed(2));
}
function clampParticleFps(value, fallback) {
  return typeof value === "number" && value > 0 ? clampNumber(Math.round(value), PARTICLE_FPS_MIN, PARTICLE_FPS_MAX) : fallback;
}
function clampNumber(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
function isValidHex(value) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

// src/client/settings.js
var SETTINGS_KEY = PACKAGE_ID + ".settings";
var SETTINGS_EVENT = PACKAGE_ID + ":settings";
var SETTINGS_VERSION = 3;
var LEGACY_KEY_MAP = {
  menuSlider: "sliderOn",
  stops: "sliderStops",
  bubbles: "sliderBubbles",
  bubbleCount: "sliderBubbleCount",
  bubbleSpeed: "sliderBubbleSpeed",
  bubbleThreshold: "sliderBubbleThreshold",
  maxFollow: "sliderGradientFollow",
  maxFrom: "sliderGradientFrom",
  maxTo: "sliderGradientTo",
  meterMode: "seatMeterMode",
  meterFrom: "seatMeterFrom",
  meterTo: "seatMeterTo",
  borderOn: "composerBorderOn",
  borderLight: "composerBorderLight",
  borderDark: "composerBorderDark",
  particlesOn: "composerParticlesOn",
  particleLight: "composerParticlesLight",
  particleDark: "composerParticlesDark"
};
var PRESET_ZCODE_ID = "preset:zcode";
var PRESET_HS_ID = "preset:highspeed";
var DEFAULT_THEME_ID = PRESET_HS_ID;
var PRESET_THEMES = {
  "preset:zcode": {
    effort: { from: "#1e8a3e", to: "#2b7fff", fromDark: "#46bf72", toDark: "#2b7fff", mode: "solid", space: "oklch" },
    maxGradient: { follow: false, mode: "gradient", from: "#1e8a3e", to: "#2b7fff", fromDark: "#46bf72", toDark: "#2b7fff" },
    bubbles: { rhythm: "default", count: 12, speed: 1, threshold: 100, countFade: false, speedFade: false },
    meter: { mode: "follow", from: "#1e8a3e", to: "#2b7fff" },
    text: { mode: "follow", color: "#2b7fff" },
    menuText: { mode: "follow", color: "#2b7fff" },
    seat: { borderOn: false, borderLight: "#6041ff", borderDark: "#b392ff", glowOn: false, glowLight: "#6041ff", glowDark: "#b392ff" },
    composer: {
      borderOn: false,
      borderLight: "#6041ff",
      borderDark: "#b392ff",
      glowOn: false,
      glowLight: "#6041ff",
      glowDark: "#b392ff",
      particlesOn: false,
      particlesLight: "#7453b0",
      particlesDark: "#b392ff",
      particlesFps: 30
    }
  },
  "preset:highspeed": {
    effort: { from: "#2b7fff", to: "#ad46ff", fromDark: "#2b7fff", toDark: "#ad46ff", mode: "solid", space: "oklab" },
    maxGradient: { follow: false, mode: "gradient", from: "#2b7fff", to: "#ad46ff", fromDark: "#2b7fff", toDark: "#ad46ff" },
    bubbles: { rhythm: "highspeed", count: 32, speed: 1, threshold: 100, countFade: false, speedFade: false },
    meter: { mode: "follow", from: "#2b7fff", to: "#ad46ff" },
    text: { mode: "follow", color: "#ad46ff" },
    menuText: { mode: "follow", color: "#ad46ff" },
    seat: { borderOn: true, borderLight: "#6041ff", borderDark: "#6041ff", glowOn: true, glowLight: "#6041ff", glowDark: "#a888f2" },
    composer: {
      borderOn: true,
      borderLight: "#6041ff",
      borderDark: "#6041ff",
      glowOn: true,
      glowLight: "#6041ff",
      glowDark: "#a888f2",
      particlesOn: true,
      particlesLight: "#7453b0",
      particlesDark: "#b392ff",
      particlesFps: 30
    }
  }
};
function presetTheme(id) {
  return cloneTheme(PRESET_THEMES[id] || PRESET_THEMES[DEFAULT_THEME_ID]);
}
function cloneTheme(theme) {
  return JSON.parse(JSON.stringify(theme));
}
function defaultTheme() {
  return presetTheme(DEFAULT_THEME_ID);
}
var THEME_FIELDS = [
  ["effort", "from", "effortFrom", "hex"],
  ["effort", "to", "effortTo", "hex"],
  ["effort", "fromDark", "effortFromDark", "hex"],
  ["effort", "toDark", "effortToDark", "hex"],
  ["effort", "space", "effortSpace", "space"],
  ["effort", "mode", "effortMode", "colorMode"],
  ["maxGradient", "follow", "sliderGradientFollow", "bool"],
  ["maxGradient", "from", "sliderGradientFrom", "hex"],
  ["maxGradient", "to", "sliderGradientTo", "hex"],
  ["maxGradient", "fromDark", "sliderGradientFromDark", "hex"],
  ["maxGradient", "toDark", "sliderGradientToDark", "hex"],
  ["maxGradient", "mode", "sliderGradientMode", "colorMode"],
  ["bubbles", "count", "sliderBubbleCount", "count"],
  ["bubbles", "rhythm", "sliderBubbleRhythm", "rhythm"],
  ["bubbles", "speed", "sliderBubbleSpeed", "speed"],
  ["bubbles", "threshold", "sliderBubbleThreshold", "pct"],
  ["bubbles", "countFade", "sliderBubbleCountFade", "bool"],
  ["bubbles", "speedFade", "sliderBubbleSpeedFade", "bool"],
  ["meter", "mode", "seatMeterMode", "mode"],
  ["meter", "from", "seatMeterFrom", "hex"],
  ["meter", "to", "seatMeterTo", "hex"],
  ["text", "mode", "seatTextMode", "textMode"],
  ["text", "color", "seatTextFixedColor", "hex"],
  ["menuText", "mode", "menuTextMode", "textMode"],
  ["menuText", "color", "menuTextFixedColor", "hex"],
  ["seat", "borderOn", "seatBorderOn", "bool"],
  ["seat", "borderLight", "seatBorderLight", "hex"],
  ["seat", "borderDark", "seatBorderDark", "hex"],
  ["seat", "glowOn", "seatGlowOn", "bool"],
  ["seat", "glowLight", "seatGlowLight", "hex"],
  ["seat", "glowDark", "seatGlowDark", "hex"],
  ["composer", "borderOn", "composerBorderOn", "bool"],
  ["composer", "borderLight", "composerBorderLight", "hex"],
  ["composer", "borderDark", "composerBorderDark", "hex"],
  ["composer", "glowOn", "composerGlowOn", "bool"],
  ["composer", "glowLight", "composerGlowLight", "hex"],
  ["composer", "glowDark", "composerGlowDark", "hex"],
  ["composer", "particlesOn", "composerParticlesOn", "bool"],
  ["composer", "particlesLight", "composerParticlesLight", "hex"],
  ["composer", "particlesDark", "composerParticlesDark", "hex"],
  ["composer", "particlesFps", "composerParticlesFps", "fps"]
];
var THEME_VALIDATORS = {
  hex: function(value, theme, section, field) {
    if (isValidHex(value)) theme[section][field] = value;
  },
  bool: function(value, theme, section, field) {
    if (typeof value === "boolean") theme[section][field] = value;
  },
  pct: function(value, theme, section, field) {
    if (typeof value === "number") theme[section][field] = clampNumber(value, 0, 100);
  },
  space: function(value, theme, section, field) {
    if (value === "oklab" || value === "oklch" || value === "srgb") theme[section][field] = value;
  },
  mode: function(value, theme, section, field) {
    if (value === "solid" || value === "custom") theme[section][field] = value;
  },
  textMode: function(value, theme, section, field) {
    if (value === "solid") theme[section][field] = value;
  },
  colorMode: function(value, theme, section, field) {
    if (value === "level" || value === "gradient" || value === "solid") theme[section][field] = value;
  },
  rhythm: function(value, theme, section, field) {
    if (value === "default" || value === "highspeed") theme[section][field] = value;
  },
  count: function(value, theme, section, field) {
    if (typeof value === "number") theme[section][field] = clampBubbleCount(value, BUBBLE_COUNT_MIN);
  },
  speed: function(value, theme, section, field) {
    if (typeof value === "number") theme[section][field] = clampBubbleSpeed(value, BUBBLE_SPEED_MIN);
  },
  fps: function(value, theme, section, field) {
    if (typeof value === "number") theme[section][field] = clampParticleFps(value, theme[section][field]);
  }
};
var VISUAL_DEFAULTS = themeToFlat(presetTheme(DEFAULT_THEME_ID));
var SETTINGS_SCHEMA = [
  { key: "seatThink", label: "{level}\u6307\u793A\u6761", default: true },
  { key: "seatTextColor", label: "\u6863\u4F4D\u6587\u5B57", default: true },
  { key: "menuTextColor", label: "\u6863\u4F4D\u6587\u5B57", default: true },
  { key: "sliderOn", label: "\u6863\u4F4D\u6ED1\u6746", default: true },
  { key: "sliderStops", label: "\u6863\u4F4D\u5706\u70B9", default: true },
  { key: "sliderStopsHoverGrow", label: "\u60AC\u505C\u653E\u5927", default: true },
  { key: "sliderBubbles", label: "\u6863\u4F4D\u52A8\u6548", default: true }
];
function schemaDefaults() {
  var schema = SETTINGS_SCHEMA;
  var out = {};
  for (var i = 0; i < schema.length; i += 1) out[schema[i].key] = schema[i].default;
  out.sliderMotion = "snap";
  out.seatOrder = "effort-meter-model";
  out.activeThemeId = DEFAULT_THEME_ID;
  out.theme = defaultTheme();
  return out;
}
function visualDefaults() {
  return Object.assign({}, VISUAL_DEFAULTS);
}
function normalizeTheme(raw) {
  var theme = defaultTheme();
  if (!raw || typeof raw !== "object") return theme;
  for (var i = 0; i < THEME_FIELDS.length; i += 1) {
    var spec = THEME_FIELDS[i];
    var section = raw[spec[0]];
    if (!section || typeof section !== "object") continue;
    var value = section[spec[1]];
    if (value === void 0) continue;
    THEME_VALIDATORS[spec[3]](value, theme, spec[0], spec[1]);
  }
  if (raw.effort && typeof raw.effort === "object") {
    if (raw.effort.mode === void 0) theme.effort.mode = "gradient";
    if (raw.effort.fromDark === void 0 && isValidHex(raw.effort.from)) theme.effort.fromDark = theme.effort.from;
    if (raw.effort.toDark === void 0 && isValidHex(raw.effort.to)) theme.effort.toDark = theme.effort.to;
  }
  if (raw.maxGradient && typeof raw.maxGradient === "object") {
    if (raw.maxGradient.fromDark === void 0 && isValidHex(raw.maxGradient.from)) theme.maxGradient.fromDark = theme.maxGradient.from;
    if (raw.maxGradient.toDark === void 0 && isValidHex(raw.maxGradient.to)) theme.maxGradient.toDark = theme.maxGradient.to;
  }
  ["seat", "composer"].forEach(function(name) {
    var source = raw[name];
    if (!source || typeof source !== "object") return;
    if (name === "composer" && source.glowDark === void 0 && !isValidHex(source.borderDark)) {
      theme.composer.borderDark = "#b392ff";
    }
    if (source.glowLight === void 0) theme[name].glowLight = theme[name].borderLight;
    if (source.glowDark === void 0) theme[name].glowDark = theme[name].borderDark;
  });
  return theme;
}
function pickWithLegacy(source, key) {
  if (source[key] !== void 0) return source[key];
  for (var oldKey in LEGACY_KEY_MAP) {
    if (LEGACY_KEY_MAP[oldKey] === key && source[oldKey] !== void 0) return source[oldKey];
  }
  return void 0;
}
function flatToTheme(raw) {
  if (!raw || typeof raw !== "object") return null;
  var pick = function(key) {
    return pickWithLegacy(raw, key);
  };
  var found = false;
  for (var i = 0; i < THEME_FIELDS.length; i += 1) {
    if (pick(THEME_FIELDS[i][2]) !== void 0) {
      found = true;
      break;
    }
  }
  if (!found) return null;
  var theme = {};
  for (var j = 0; j < THEME_FIELDS.length; j += 1) {
    var spec = THEME_FIELDS[j];
    if (!theme[spec[0]]) theme[spec[0]] = {};
    theme[spec[0]][spec[1]] = pick(spec[2]);
  }
  return theme;
}
function validSeatOrder(value) {
  if (typeof value !== "string") return false;
  var parts = value.split("-");
  return parts.length === 3 && ["model", "effort", "meter"].every(function(part) {
    return parts.indexOf(part) >= 0;
  });
}
function normalizeSettings(raw) {
  var schema = SETTINGS_SCHEMA;
  var out = schemaDefaults();
  var source = raw && typeof raw === "object" ? raw : {};
  var pick = function(key) {
    return pickWithLegacy(source, key);
  };
  for (var i = 0; i < schema.length; i += 1) {
    var item = schema[i];
    var value = pick(item.key);
    if (value === void 0) continue;
    if (typeof value === "boolean") out[item.key] = value;
  }
  out.sliderMotion = source.sliderMotion === "follow" ? "follow" : "snap";
  out.seatOrder = validSeatOrder(source.seatOrder) ? source.seatOrder : "effort-meter-model";
  out.activeThemeId = source.activeThemeId === PRESET_ZCODE_ID ? PRESET_ZCODE_ID : DEFAULT_THEME_ID;
  if (source.theme && typeof source.theme === "object") out.theme = normalizeTheme(source.theme);
  else {
    var migrated = flatToTheme(source);
    if (migrated !== null) out.theme = normalizeTheme(migrated);
    else out.theme = presetTheme(out.activeThemeId);
  }
  var storedRhythm = source.theme && source.theme.bubbles ? source.theme.bubbles.rhythm : source.sliderBubbleRhythm;
  if (storedRhythm !== "default" && storedRhythm !== "highspeed") {
    out.theme.bubbles.rhythm = out.activeThemeId === PRESET_ZCODE_ID ? "default" : "highspeed";
  }
  return out;
}
function themeToFlat(theme) {
  var t2 = theme && typeof theme === "object" ? theme : defaultTheme();
  var out = {};
  for (var i = 0; i < THEME_FIELDS.length; i += 1) {
    out[THEME_FIELDS[i][2]] = t2[THEME_FIELDS[i][0]][THEME_FIELDS[i][1]];
  }
  return out;
}
function switchView(settings) {
  var out = {};
  for (var i = 0; i < SETTINGS_SCHEMA.length; i += 1) {
    var key = SETTINGS_SCHEMA[i].key;
    out[key] = settings ? settings[key] === true : true;
  }
  return out;
}
var EFFECTIVE_MEMO = /* @__PURE__ */ new WeakMap();
function effectiveVisual(settings) {
  var key = settings && typeof settings === "object" ? settings : null;
  if (key !== null) {
    var memo = EFFECTIVE_MEMO.get(key);
    if (memo) return memo;
  }
  var theme = settings && settings.theme ? settings.theme : defaultTheme();
  var out = Object.assign({}, switchView(settings), themeToFlat(theme), { sliderMotion: settings && settings.sliderMotion === "follow" ? "follow" : "snap", seatOrder: settings && validSeatOrder(settings.seatOrder) ? settings.seatOrder : "effort-meter-model" });
  if (key !== null) EFFECTIVE_MEMO.set(key, out);
  return out;
}
var settingsCache = null;
var settingsRaw = null;
function readSettings() {
  var raw = null;
  try {
    if (typeof localStorage !== "undefined" && localStorage) raw = localStorage.getItem(SETTINGS_KEY);
  } catch (error) {
    if (settingsCache !== null) return settingsCache;
  }
  if (settingsCache !== null && raw === settingsRaw) return settingsCache;
  var parsed = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch (error) {
    parsed = null;
  }
  var out = normalizeSettings(parsed);
  out.v = SETTINGS_VERSION;
  settingsCache = out;
  settingsRaw = raw;
  return out;
}
function mergeThemePatch(currentTheme, patch) {
  var next = cloneTheme(currentTheme);
  for (var section in patch) {
    if (patch[section] && typeof patch[section] === "object" && next[section]) {
      Object.assign(next[section], patch[section]);
    }
  }
  return next;
}
function writeSettings(patch) {
  var cur = readSettings();
  var merged = Object.assign({}, cur);
  if (patch && typeof patch === "object") {
    if (patch.theme && typeof patch.theme === "object") {
      merged.theme = mergeThemePatch(cur.theme, patch.theme);
    }
    for (var k2 in patch) {
      if (Object.prototype.hasOwnProperty.call(patch, k2) && k2 !== "theme") merged[k2] = patch[k2];
    }
  }
  var next = normalizeSettings(merged);
  next.v = SETTINGS_VERSION;
  var raw = JSON.stringify(next);
  if (typeof localStorage === "undefined" || !localStorage) throw new Error("Storage unavailable");
  localStorage.setItem(SETTINGS_KEY, raw);
  settingsCache = next;
  settingsRaw = raw;
  try {
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
      window.dispatchEvent(new CustomEvent(SETTINGS_EVENT));
    }
  } catch (error) {
  }
  return next;
}
function resetSettings() {
  return writeSettings(schemaDefaults());
}

// src/client/model-data.js
var EMPTY_SNAPSHOT = Object.freeze({
  current: null,
  groups: []
});
function modelKeyOf(state) {
  var current = state && state.current;
  if (!current || typeof current.provider !== "string" || typeof current.model !== "string") return null;
  return current.provider + "\0" + current.model;
}
function modelOf(state) {
  var current = state && state.current;
  if (!current || typeof current.provider !== "string" || typeof current.model !== "string") return null;
  var groups = state && Array.isArray(state.groups) ? state.groups : [];
  for (var i = 0; i < groups.length; i += 1) {
    var group = groups[i];
    if (!group || group.id !== current.provider) continue;
    var models = Array.isArray(group.models) ? group.models : [];
    for (var j = 0; j < models.length; j += 1) {
      if (models[j] && models[j].id === current.model) return models[j];
    }
  }
  return null;
}
function levelsOf(state) {
  var model = modelOf(state);
  var efforts = model && model.reasoning && Array.isArray(model.reasoning.efforts) ? model.reasoning.efforts : [];
  var out = [];
  var provider = state && state.current && state.current.provider;
  var hidesOff = provider === "deepseek-account" || provider === "deepseek-official";
  var defaultEffort = model && model.reasoning && model.reasoning.defaultEffort;
  for (var i = 0; i < efforts.length; i += 1) {
    var effort = efforts[i];
    if (!effort || typeof effort.id !== "string" || effort.id.length === 0) continue;
    if (effort.id.trim().toLowerCase() === "default") continue;
    if (hidesOff && effort.id === "off" && defaultEffort !== "off") continue;
    out.push({
      id: effort.id,
      name: typeof effort.name === "string" && effort.name.length > 0 ? effort.name : effort.id
    });
  }
  return out;
}
function resolveLevels(liveLevels, liveKey, cache, status) {
  if (liveLevels.length > 0) {
    cache.key = liveKey;
    cache.levels = liveLevels;
    return liveLevels;
  }
  if (status === "ready" || status === "selecting") {
    cache.key = liveKey;
    cache.levels = liveLevels;
    return liveLevels;
  }
  var sameModel = liveKey === null || cache.key === null || liveKey === cache.key;
  if (cache.levels.length > 0 && sameModel) return cache.levels;
  return liveLevels;
}
function effectiveEffortId(state) {
  var current = state && state.current;
  if (current && typeof current.reasoningEffort === "string" && current.reasoningEffort.length > 0) {
    return current.reasoningEffort;
  }
  var model = modelOf(state);
  var fallback = model && model.reasoning && model.reasoning.defaultEffort;
  return typeof fallback === "string" && fallback.length > 0 ? fallback : null;
}
function indexOfLevel(levels, id) {
  if (typeof id !== "string") return -1;
  for (var i = 0; i < levels.length; i += 1) if (levels[i].id === id) return i;
  return -1;
}

// src/client/algorithms.js
var NO_THOUGHT_LEVEL_VALUES = ["disabled", "false", "no", "none", "nothink", "no-think", "no_think", "off"];
function normalizeThoughtText(value) {
  return String(value == null ? "" : value).trim().toLowerCase();
}
function isNoThoughtLevel(level) {
  return NO_THOUGHT_LEVEL_VALUES.indexOf(normalizeThoughtText(level && level.id)) >= 0;
}
function thoughtDisplay(levels, valueId) {
  var index = indexOfLevel(levels, valueId);
  var current = index >= 0 ? levels[index] : null;
  var thinking = [];
  for (var i = 0; i < levels.length; i += 1) if (!isNoThoughtLevel(levels[i])) thinking.push(levels[i]);
  var filled = current !== null && !isNoThoughtLevel(current);
  var position = index >= 0 ? sliderFraction(index, levels.length) * 100 : 0;
  var meterPct = filled ? position : 0;
  return {
    label: current !== null ? current.name : "\u2014",
    levelCount: levels.length,
    meterPct,
    sliderPct: position,
    filled,
    // 思考档线性分数 0..1（off/未填充 = 0；单思考档 = 1）：竖条/文字/胶囊采样共用的一把尺
    fraction: filled ? thinking.length > 1 ? thinking.indexOf(current) / (thinking.length - 1) : 1 : 0
  };
}
function sliderBubblesOn(vc, display) {
  return vc.sliderOn === true && vc.sliderBubbles === true && vc.motionReduced !== true && display.filled === true && display.levelCount > 1 && display.sliderPct >= vc.sliderBubbleThreshold;
}
function effectPairActive(vc, display) {
  return vc.sliderGradientFollow === false && sliderBubblesOn(vc, display);
}
function activeColorPair(vc, display) {
  return effectPairActive(vc, display) ? maxPairOf(vc) : { from: vc.effortFrom, to: vc.effortTo };
}
function seatThinkColors(vc, display) {
  if (display.filled !== true) return { background: "", textColor: "" };
  var pair = activeColorPair(vc, display);
  return {
    background: meterBackgroundFor(vc, display),
    textColor: vc.seatTextMode === "solid" ? vc.seatTextFixedColor : mixColor(display.fraction, pair.from, pair.to, vc.effortSpace)
  };
}
function menuEffortTextColor(vc, display) {
  if (vc.menuTextColor !== true || display.filled !== true) return "";
  var pair = activeColorPair(vc, display);
  return vc.menuTextMode === "solid" ? vc.menuTextFixedColor : mixColor(display.fraction, pair.from, pair.to, vc.effortSpace);
}
function seatVisualModel(vc, display) {
  var colors = seatThinkColors(vc, display);
  return {
    visible: vc.seatThink === true || vc.seatTextColor === true || vc.seatBorderOn === true || vc.seatGlowOn === true,
    meter: vc.seatThink === true,
    order: vc.seatOrder,
    pct: display.meterPct,
    border: vc.seatBorderOn === true,
    glow: vc.seatGlowOn === true,
    color: vc.seatThink === true ? colors.background : "",
    textColor: vc.seatTextColor === true ? colors.textColor : ""
  };
}
function effortPresentation(levels, effectiveId, optimistic, fallbackIndex, draftId, retainedLabel) {
  if (draftId !== null && draftId !== void 0) {
    var draftIndex = indexOfLevel(levels, draftId);
    if (draftIndex >= 0) return { index: draftIndex, display: thoughtDisplay(levels, draftId), isDefault: false };
  }
  var id = optimistic !== null ? optimistic.id : effectiveId;
  if (id === null || typeof id === "string" && id.trim().toLowerCase() === "default") {
    var offIndex = -1;
    for (var i = 0; i < levels.length; i += 1) {
      if (isNoThoughtLevel(levels[i])) {
        offIndex = i;
        break;
      }
    }
    return { index: offIndex >= 0 ? offIndex : 0, display: thoughtDisplay(levels, null), isDefault: true };
  }
  var index = indexOfLevel(levels, id);
  if (index < 0) {
    index = fallbackIndex;
    var fallback = levels[index];
    var unknown = thoughtDisplay(levels, isNoThoughtLevel({ id }) ? null : fallback ? fallback.id : null);
    unknown.label = optimistic !== null ? id : retainedLabel || id;
    return { index, display: unknown, isDefault: false };
  }
  return { index, display: thoughtDisplay(levels, id), isDefault: false };
}
function sliderFraction(index, count) {
  if (count <= 1) return count === 1 ? 1 : 0;
  return clampNumber(index, 0, count - 1) / (count - 1);
}
function fillWidthCss(fraction) {
  return "calc(" + STOP_INSET_PX + "px + (100% - " + THUMB_W_PX + "px) * " + fraction + ")";
}
function thumbLeftCss(fraction) {
  return "calc((100% - " + THUMB_W_PX + "px) * " + fraction + ")";
}
function fractionFromClientX(rect, clientX) {
  var trackWidth = rect.width - THUMB_W_PX;
  return trackWidth > 0 && Number.isFinite(clientX) ? clampNumber((clientX - rect.left - STOP_INSET_PX) / trackWidth, 0, 1) : null;
}
function indexFromClientX(rect, clientX, count) {
  var fraction = fractionFromClientX(rect, clientX);
  return fraction === null ? -1 : Math.round(fraction * (count - 1));
}
function stopCenterX(rect, index, count) {
  var trackWidth = rect.width - THUMB_W_PX;
  return trackWidth > 0 ? rect.left + STOP_INSET_PX + trackWidth * index / Math.max(1, count - 1) : 0;
}
function hoveredStopIndex(rect, clientX, pointerType, count) {
  var index = indexFromClientX(rect, clientX, count);
  var level = count > 0 && index >= 0 && index < count;
  if (!level || pointerType === "touch") return -1;
  return Math.abs(clientX - stopCenterX(rect, index, count)) <= 10 ? index : -1;
}
function mixRgb(t2, from, to) {
  var k = clampNumber(t2, 0, 1);
  var a = hexToRgb(from);
  var b = hexToRgb(to);
  return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * k) + ", " + Math.round(a[1] + (b[1] - a[1]) * k) + ", " + Math.round(a[2] + (b[2] - a[2]) * k) + ")";
}
function mixColor(t2, from, to, space) {
  var k = clampNumber(t2, 0, 1);
  var mode = spaceOf(space);
  if (mode === "srgb" || k === 0 || k === 1 || from === to) return mixRgb(k, from, to);
  var interpolation = mode === "oklch" ? "oklch shorter hue" : "oklab";
  return "color-mix(in " + interpolation + ", " + from + " " + (1 - k) * 100 + "%, " + to + ")";
}
function spaceOf(space) {
  return space === "oklab" ? "oklab" : space === "srgb" ? "srgb" : "oklch";
}
function meterBackgroundFor(vc, display) {
  if (vc.seatMeterMode === "solid") return vc.seatMeterFrom;
  if (vc.seatMeterMode === "custom") return meterGradientCss(vc.seatMeterFrom, vc.seatMeterTo, vc.effortSpace);
  var pair = activeColorPair(vc, display);
  var custom = effectPairActive(vc, display);
  var mode = custom ? vc.sliderGradientMode : vc.effortMode;
  if (mode === "solid") return pair.from;
  if (mode === "level") return mixColor(display.fraction, pair.from, pair.to, vc.effortSpace);
  return meterGradientCss(pair.from, pair.to, vc.effortSpace);
}
function meterGradientCss(from, to, space) {
  return gradientCss(from, to, spaceOf(space)) + " center bottom / 100% 100cqh no-repeat";
}
function maxPairOf(vc) {
  var from = vc.sliderGradientFollow === false ? vc.sliderGradientFrom : vc.effortFrom;
  var to = vc.sliderGradientFollow === false ? vc.sliderGradientTo : vc.effortTo;
  if (vc.sliderGradientFollow === false && vc.sliderGradientMode === "solid") to = from;
  return { from, to };
}
var EFFORT_BUBBLES = [
  { top: 4, size: 2, duration: 2.6, delay: -0.4 },
  { top: 14, size: 3, duration: 3.2, delay: -2.1 },
  { top: 8, size: 4, duration: 2.8, delay: -1.1 },
  { top: 18, size: 2, duration: 3.6, delay: -0.8 },
  { top: 3, size: 3, duration: 3, delay: -2.5 },
  { top: 12, size: 2, duration: 3.4, delay: -1.7 },
  { top: 6, size: 3, duration: 3.1, delay: -0.9 },
  { top: 17, size: 4, duration: 2.9, delay: -2.3 },
  { top: 10, size: 2, duration: 3.5, delay: -0.2 },
  { top: 2, size: 2, duration: 2.7, delay: -1.8 },
  { top: 15, size: 3, duration: 3.3, delay: -1.2 },
  { top: 7, size: 4, duration: 3.6, delay: -3.1 }
];
function bubblesFor(cfg) {
  var speed = clampBubbleSpeed(cfg && cfg.speed, 1);
  var count = clampBubbleCount(cfg && cfg.count, EFFORT_BUBBLES.length);
  var highspeed = cfg && cfg.rhythm === "highspeed";
  var out = [];
  for (var i = 0; i < count; i += 1) {
    var template = EFFORT_BUBBLES[i % EFFORT_BUBBLES.length];
    var duration = highspeed ? (8 + i % 5) / 10 : template.duration;
    var delay = highspeed ? -i * 0.137 : template.delay;
    out.push({
      top: template.top,
      size: template.size,
      duration: duration / speed,
      delay: delay / speed
    });
  }
  return out;
}
var BUBBLE_REVEAL_WINDOW = 0.22;
var GOLDEN_RATIO = 0.6180339887498949;
function bubbleRevealThresholds(count) {
  var order = [];
  for (var i = 0; i < count; i += 1) order.push(i);
  order.sort(function(a, b) {
    var fa = fracOf((a + 1) * GOLDEN_RATIO), fb = fracOf((b + 1) * GOLDEN_RATIO);
    return fa - fb || a - b;
  });
  var out = new Array(count);
  for (var rank = 0; rank < count; rank += 1) {
    out[order[rank]] = count > 1 ? Math.round(rank / (count - 1) * (1 - BUBBLE_REVEAL_WINDOW) * 1e4) / 1e4 : 0;
  }
  return out;
}
function fracOf(value) {
  return value - Math.floor(value);
}
function bubbleFlowProgress(sliderPct, threshold) {
  var span = 100 - clampNumber(threshold, 0, 100);
  if (span <= 0) return sliderPct >= 100 ? 1 : 0;
  return clampNumber((sliderPct - threshold) / span, 0, 1);
}
function bubbleFlowRate(progress) {
  var p = clampNumber(progress, 0, 1);
  return p * p;
}
var HEX_RGB_CACHE = {};
function hexToRgb(hex) {
  var key = String(hex);
  var hit = HEX_RGB_CACHE[key];
  if (hit) return hit;
  var v = isValidHex(hex) ? hex : "#000000";
  var rgb = [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
  HEX_RGB_CACHE[key] = rgb;
  return rgb;
}
function rgbaFrom(hex, alpha) {
  var c = hexToRgb(hex);
  return "rgb(" + c[0] + " " + c[1] + " " + c[2] + " / " + alpha + "%)";
}
function particlePaletteFrom(particles) {
  var p = particles || {};
  var fallback = PRESET_THEMES[DEFAULT_THEME_ID].composer;
  var light = isValidHex(p.composerParticlesLight) ? p.composerParticlesLight : fallback.particlesLight;
  var dark = isValidHex(p.composerParticlesDark) ? p.composerParticlesDark : fallback.particlesDark;
  return {
    light: { color: rgbaFrom(light, 76), highlight: rgbaFrom(light, 100), glow: rgbaFrom(light, 38) },
    dark: { color: rgbaFrom(dark, 76), highlight: rgbaFrom(dark, 100), glow: rgbaFrom(dark, 68) }
  };
}
function gradientCss(from, to, mode, deg) {
  var axis = typeof deg === "string" ? deg : "0deg";
  var interp = mode === "oklab" ? axis + " in oklab" : mode === "srgb" ? axis + " in srgb" : axis + " in oklch shorter hue";
  return "linear-gradient(" + interp + ", " + from + " 0%, " + to + " 100%)";
}
function visualForAppearance(vc, dark) {
  var from = dark ? vc.effortFromDark : vc.effortFrom;
  var to = dark ? vc.effortToDark : vc.effortTo;
  return Object.assign({}, vc, {
    effortFrom: from,
    effortTo: vc.effortMode === "solid" ? from : to,
    sliderGradientFrom: dark ? vc.sliderGradientFromDark : vc.sliderGradientFrom,
    sliderGradientTo: dark ? vc.sliderGradientToDark : vc.sliderGradientTo
  });
}
function themeVarDecls(vc) {
  var space = spaceOf(vc.effortSpace);
  var light = visualForAppearance(vc, false);
  var dark = visualForAppearance(vc, true);
  var maxPair = maxPairOf(light);
  var darkMaxPair = maxPairOf(dark);
  return {
    light: "--dts-success:" + light.effortFrom + ";--dts-blue:" + light.effortTo + ";--dts-base-grad:" + gradientCss(light.effortTo, light.effortFrom, space, "270deg") + ";--dts-max-grad:" + gradientCss(maxPair.to, maxPair.from, space, "270deg") + ";--dts-seat-border:" + vc.seatBorderLight + ";--dts-seat-glow:" + vc.seatGlowLight + ";--dts-composer-border:" + vc.composerBorderLight + ";--dts-composer-glow:" + vc.composerGlowLight + ";",
    dark: "--dts-success:" + dark.effortFrom + ";--dts-blue:" + dark.effortTo + ";--dts-base-grad:" + gradientCss(dark.effortTo, dark.effortFrom, space, "270deg") + ";--dts-max-grad:" + gradientCss(darkMaxPair.to, darkMaxPair.from, space, "270deg") + ";--dts-seat-border:" + vc.seatBorderDark + ";--dts-seat-glow:" + vc.seatGlowDark + ";--dts-composer-border:" + vc.composerBorderDark + ";--dts-composer-glow:" + vc.composerGlowDark + ";"
  };
}
function scopedThemeVarsCss(decls, scope, darkSelector) {
  var hostDark = "body[" + HOST_DARK_ATTR + "]";
  var darkScope = darkSelector || (scope === ":root" ? hostDark : hostDark + " " + scope);
  return scope + "{" + decls.light + "}" + darkScope + "{" + decls.dark + "}";
}
function applyThemeVars(vc) {
  if (typeof document === "undefined" || !document) return;
  return ensureStyleEl(
    function() {
      return typeof document.getElementById === "function" ? document.getElementById("dts-theme-vars") : null;
    },
    scopedThemeVarsCss(themeVarDecls(vc), ":root"),
    function(style) {
      style.id = "dts-theme-vars";
    }
  );
}

// src/client/directory.js
function createDirectoryAccess(ctx, sessionId, timers) {
  var listeners = [];
  var directory = null;
  var unsubscribe = null;
  var last = EMPTY_SNAPSHOT;
  var retryIndex = 0;
  var retryTimer = null;
  var closed = false;
  function notify() {
    var current = listeners.slice();
    for (var i = 0; i < current.length; i += 1) {
      try {
        current[i]();
      } catch (error) {
      }
    }
  }
  function scheduleRetry() {
    if (closed || retryTimer !== null) return;
    var delay = RETRY_DELAYS[Math.min(retryIndex, RETRY_DELAYS.length - 1)];
    retryIndex += 1;
    retryTimer = timers.set(function() {
      retryTimer = null;
      if (resolve() !== null) {
        notify();
        return;
      }
      scheduleRetry();
    }, delay);
  }
  function resolve() {
    if (closed) return null;
    var fresh = null;
    try {
      fresh = ctx.modelDirectories.directoryFor(sessionId);
    } catch (error) {
      fresh = null;
    }
    if (!fresh || !fresh.store || typeof fresh.store.getSnapshot !== "function") fresh = null;
    if (fresh === directory) return directory;
    if (unsubscribe !== null) {
      try {
        unsubscribe();
      } catch (error) {
      }
      unsubscribe = null;
    }
    directory = fresh;
    last = EMPTY_SNAPSHOT;
    if (directory !== null) {
      retryIndex = 0;
      try {
        unsubscribe = typeof directory.store.subscribe === "function" ? directory.store.subscribe(notify) : null;
      } catch (error) {
        unsubscribe = null;
      }
      kickLoad();
    }
    return directory;
  }
  function kickLoad() {
    if (closed || directory === null || typeof directory.load !== "function") return;
    var target = directory;
    try {
      Promise.resolve(target.load()).catch(function() {
      });
    } catch (error) {
    }
  }
  return {
    activate: function() {
      closed = false;
    },
    getSnapshot: function() {
      if (closed) return EMPTY_SNAPSHOT;
      if (directory !== null) {
        try {
          var value = directory.store.getSnapshot();
          if (value && typeof value === "object") last = value;
        } catch (error) {
        }
      }
      return last;
    },
    subscribe: function(listener) {
      if (closed) return function() {
      };
      listeners.push(listener);
      if (directory === null) {
        resolve();
        if (directory === null) scheduleRetry();
      }
      return function() {
        var at = listeners.indexOf(listener);
        if (at >= 0) listeners.splice(at, 1);
      };
    },
    directory: function() {
      var previous = directory;
      var fresh = resolve();
      if (!closed && fresh !== previous) {
        if (fresh === null) scheduleRetry();
        else if (retryTimer !== null) {
          timers.clear(retryTimer);
          retryTimer = null;
        }
        notify();
      }
      return fresh;
    },
    dispose: function() {
      closed = true;
      listeners.length = 0;
      if (retryTimer !== null) {
        try {
          timers.clear(retryTimer);
        } catch (error) {
        }
        retryTimer = null;
      }
      if (unsubscribe !== null) {
        try {
          unsubscribe();
        } catch (error) {
        }
        unsubscribe = null;
      }
      directory = null;
    }
  };
}

// src/client/commit.js
function errorTextOf(error) {
  if (error && typeof error.message === "string" && error.message.length > 0) return error.message;
  if (typeof error === "string" && error.length > 0) return error;
  return t("\u6863\u4F4D\u5207\u6362\u5931\u8D25");
}
function createCommitController(access, timers, update) {
  var current = null;
  var closed = false;
  var modelKey = null;
  var unsubscribe = null;
  var onModelChange = null;
  function syncModel() {
    if (closed || !access) return;
    var next = modelKeyOf(access.getSnapshot());
    if (next === null) return;
    var changed = modelKey !== null && modelKey !== next;
    modelKey = next;
    if (changed) {
      cancel();
      if (onModelChange) onModelChange();
      update({ optimistic: null, busy: false, error: null });
    }
  }
  function cancel() {
    if (current && current.timer !== null) timers.clear(current.timer);
    current = null;
  }
  function send(level) {
    if (closed || !access || !level || typeof level.id !== "string" || !level.id) return;
    syncModel();
    var snapshot = access.getSnapshot();
    if (modelKeyOf(snapshot) === null) {
      update({ error: t("\u6A21\u578B\u76EE\u5F55\u5C1A\u672A\u5C31\u7EEA\uFF0C\u65E0\u6CD5\u5199\u5165\u6863\u4F4D") });
      return;
    }
    var directory = access.directory();
    if (!directory || typeof directory.select !== "function") {
      update({ error: t("\u6A21\u578B\u76EE\u5F55\u4E0D\u53EF\u7528\uFF0C\u6863\u4F4D\u672A\u5199\u5165") });
      return;
    }
    var latest = access.getSnapshot();
    if (modelKeyOf(latest) !== modelKeyOf(snapshot)) {
      syncModel();
      return;
    }
    if (current && current.inFlight) {
      current.queued = level;
      return;
    }
    if (latest.pending != null) return;
    if (current && !current.acked && current.id === level.id) return;
    if ((!current || current.acked) && effectiveEffortId(latest) === level.id) return;
    var selected = latest.current;
    cancel();
    var request = { id: level.id, inFlight: true, acked: false, queued: null, timer: null };
    current = request;
    update({ optimistic: { id: level.id }, error: null, busy: true });
    request.timer = timers.set(function() {
      syncModel();
      if (closed || current !== request) return;
      current = null;
      update({
        optimistic: null,
        busy: false,
        error: request.acked ? null : t("\u6863\u4F4D\u5207\u6362\u8D85\u65F6\uFF0C\u5BBF\u4E3B\u672A\u56DE\u62A5\u7ED3\u679C\uFF08\u5DF2\u56DE\u6EDA\u663E\u793A\uFF09")
      });
    }, COMMIT_DEADLINE_MS);
    var selection = { provider: selected.provider, model: selected.model, reasoningEffort: level.id };
    var result;
    try {
      result = directory.select(selection);
    } catch (error) {
      result = Promise.reject(error);
    }
    Promise.resolve(result).then(function(outcome) {
      syncModel();
      if (closed || current !== request) return;
      if (outcome && outcome.ok === false) {
        cancel();
        update({ optimistic: null, busy: false, error: errorTextOf(outcome.error) });
        return;
      }
      request.inFlight = false;
      update({ busy: false });
      var queued = request.queued;
      request.queued = null;
      if (queued && queued.id !== request.id) send(queued);
      else if (request.acked) cancel();
    }, function(error) {
      syncModel();
      if (closed || current !== request) return;
      cancel();
      update({ optimistic: null, busy: false, error: errorTextOf(error) });
    });
  }
  return {
    start: function(modelChanged) {
      closed = false;
      onModelChange = typeof modelChanged === "function" ? modelChanged : null;
      if (unsubscribe === null && access && typeof access.subscribe === "function") {
        unsubscribe = access.subscribe(syncModel);
      }
      syncModel();
    },
    send,
    acknowledge: function(id) {
      if (closed || !current) return;
      syncModel();
      if (!current || current.id !== id) return;
      current.acked = true;
      update({ optimistic: null });
      if (!current.inFlight) cancel();
    },
    dispose: function() {
      closed = true;
      onModelChange = null;
      cancel();
      if (unsubscribe !== null) {
        try {
          unsubscribe();
        } catch (error) {
        }
        unsubscribe = null;
      }
    }
  };
}

// src/client/particles.js
var PARTICLE_FPS_DEFAULT = 30;
var PARTICLE_TEAR_MS = PARTICLE_FADE_MS + 16;
var PARTICLE_COUNT = 96;
var PARTICLE_SPRITE_SIZE = 24;
var PARTICLE_RADIUS = 1;
var HIGHLIGHT_PARTICLE_RADIUS = 1.5;
var HIGHLIGHT_PARTICLE_BLUR = 7;
var HIGHLIGHT_PARTICLE_INDICES = [1, 22, 42, 56, 57, 74, 90];
function seededUnit(index, salt) {
  var value = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
}
var PARTICLES = Array.from({ length: PARTICLE_COUNT }, function(_, index) {
  var highlight = HIGHLIGHT_PARTICLE_INDICES.indexOf(index) >= 0;
  var rise = 72 + seededUnit(index, 3) * 64;
  var drift = seededUnit(index, 4) * 36 - 18;
  var sway = seededUnit(index, 5) * 16 - 8;
  var opacity = highlight ? 0.82 + seededUnit(index, 6) * 0.16 : 0.4 + seededUnit(index, 6) * 0.32;
  return {
    startTop: 94 + seededUnit(index, 1) * 6,
    startLeft: seededUnit(index, 2) * 100,
    cycleDuration: 6.4 + seededUnit(index, 7) * 4.8,
    phaseOffset: seededUnit(index, 8) * 2.6,
    highlight,
    // 五关键点通道值在构造期一次算好（帧循环零分配，不再造短命数组）
    xKeys: [0, sway * 0.35, -sway * 0.25, drift * 0.65 + sway * 0.2, drift],
    yKeys: [0, -rise * 0.38, -rise * 0.64, -rise * 0.82, -rise],
    opacityKeys: [0, opacity, opacity * 0.92, opacity * 0.7, 0]
  };
});
var PARTICLE_SCALE_KEYS = [0.55, 1.1, 1, 0.8, 0.4];
function lerpNumber(from, to, progress) {
  return from + (to - from) * progress;
}
var PARTICLE_CHANNEL_TIMES = [0, 0.12, 0.38, 0.7, 1];
function interpolateParticleChannel(progress, values) {
  var nextIndex = -1;
  for (var i = 0; i < PARTICLE_CHANNEL_TIMES.length; i += 1) {
    if (PARTICLE_CHANNEL_TIMES[i] > progress) {
      nextIndex = i;
      break;
    }
  }
  var segment = clampNumber(nextIndex - 1, 0, PARTICLE_CHANNEL_TIMES.length - 2);
  var start = PARTICLE_CHANNEL_TIMES[segment];
  var end = PARTICLE_CHANNEL_TIMES[segment + 1];
  return lerpNumber(
    values[segment],
    values[segment + 1],
    (progress - start) / Math.max(end - start, Number.EPSILON)
  );
}
function createParticleSprite(doc, color, glowColor, highlight, pixelRatio) {
  var sprite = doc.createElement("canvas");
  sprite.width = Math.ceil(PARTICLE_SPRITE_SIZE * pixelRatio);
  sprite.height = Math.ceil(PARTICLE_SPRITE_SIZE * pixelRatio);
  var ctx = sprite.getContext("2d", { alpha: true });
  if (!ctx) return sprite;
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.fillStyle = color;
  if (highlight) {
    ctx.shadowBlur = HIGHLIGHT_PARTICLE_BLUR;
    ctx.shadowColor = glowColor ?? "transparent";
  }
  ctx.beginPath();
  ctx.arc(
    PARTICLE_SPRITE_SIZE / 2,
    PARTICLE_SPRITE_SIZE / 2,
    highlight ? HIGHLIGHT_PARTICLE_RADIUS : PARTICLE_RADIUS,
    0,
    Math.PI * 2
  );
  ctx.fill();
  return sprite;
}
function acquireParticleHost(host) {
  var entry = host.__dtsParticleHosts;
  if (!entry) {
    entry = { count: 0, isolation: host.style.isolation || "" };
    host.__dtsParticleHosts = entry;
  }
  entry.count += 1;
  host.style.isolation = "isolate";
  return function() {
    entry.count -= 1;
    if (entry.count === 0) {
      host.__dtsParticleHosts = null;
      if (host.style.isolation === "isolate") host.style.isolation = entry.isolation;
    }
  };
}
function playFloatingParticles(io) {
  var doc = io.doc, win = io.win, getRect = io.getRect, host = io.host, palettes = io.palettes, getDark = io.getDark, getFps = io.getFps;
  if (!doc || !win) return function() {
  };
  var canvas = doc.createElement("canvas");
  var inHost = !!(host && host.nodeType === 1 && typeof host.insertBefore === "function");
  canvas.className = inHost ? "dts-canvas dts-canvas--particles dts-canvas--layer dts-canvas--layer--deep" : "dts-canvas dts-canvas--particles";
  canvas.setAttribute("data-dts-part", "particles");
  var releaseHost = null;
  if (inHost) {
    try {
      releaseHost = acquireParticleHost(host);
      host.insertBefore(canvas, host.firstChild);
    } catch (error) {
      if (releaseHost) releaseHost();
      return function() {
      };
    }
  } else {
    try {
      doc.body.appendChild(canvas);
    } catch (error) {
      return function() {
      };
    }
  }
  var ctx = null;
  try {
    ctx = canvas.getContext("2d", { alpha: true });
  } catch (error) {
  }
  if (!ctx) {
    try {
      if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
    } catch (error) {
    }
    if (releaseHost) releaseHost();
    return function() {
    };
  }
  var raf = null;
  var stopped = false;
  var frameFps = clampParticleFps(typeof getFps === "function" ? getFps() : PARTICLE_FPS_DEFAULT, PARTICLE_FPS_DEFAULT);
  var frameInterval = 1e3 / frameFps;
  var lastFrame = -frameInterval;
  var startAt = 0;
  var width = 0;
  var height = 0;
  var lastLeft = -1;
  var lastTop = -1;
  var sprite = null;
  var highlightSprite = null;
  var spriteDark = null;
  var spriteScale = 0;
  var observed = inHost && typeof win.ResizeObserver === "function" && typeof win.IntersectionObserver === "function";
  var box = { width: 0, height: 0 };
  var visible = true;
  var sizeObserver = null;
  var viewObserver = null;
  if (observed) {
    try {
      sizeObserver = new win.ResizeObserver(function() {
        var rect = host.getBoundingClientRect();
        box.width = rect.width;
        box.height = rect.height;
        if (box.width > 0 && box.height > 0 && visible && !stopped && raf === null) raf = win.requestAnimationFrame(frame);
      });
      sizeObserver.observe(host);
      viewObserver = new win.IntersectionObserver(function(entries) {
        visible = entries.length === 0 || entries[entries.length - 1].isIntersecting;
        if (visible && !stopped && raf === null) raf = win.requestAnimationFrame(frame);
      });
      viewObserver.observe(host);
    } catch (error) {
      observed = false;
    }
  }
  function cleanup() {
    if (stopped) return;
    stopped = true;
    if (sizeObserver) sizeObserver.disconnect();
    if (viewObserver) viewObserver.disconnect();
    if (raf !== null) {
      try {
        win.cancelAnimationFrame(raf);
      } catch (error) {
      }
      raf = null;
    }
    try {
      canvas.style.opacity = "0";
    } catch (error) {
    }
    (typeof win.setTimeout === "function" ? win.setTimeout : setTimeout)(function() {
      try {
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      } catch (error) {
      }
      try {
        if (releaseHost) releaseHost();
      } catch (error) {
      }
    }, PARTICLE_TEAR_MS);
  }
  try {
    win.requestAnimationFrame(function() {
      if (!stopped) {
        try {
          canvas.style.opacity = "1";
        } catch (error) {
        }
      }
    });
  } catch (error) {
  }
  function resize(nextWidth, nextHeight) {
    nextWidth = Math.max(1, Math.round(nextWidth));
    nextHeight = Math.max(1, Math.round(nextHeight));
    var dark = false;
    try {
      dark = typeof getDark === "function" ? getDark() === true : readBodyDark(doc);
    } catch (error) {
    }
    var scale = Math.min(typeof win.devicePixelRatio === "number" && win.devicePixelRatio || 1, 2);
    var sizeChanged = nextWidth !== width || nextHeight !== height;
    var bake = dark !== spriteDark || scale !== spriteScale;
    if (!sizeChanged && !bake) return;
    width = nextWidth;
    height = nextHeight;
    if (sizeChanged || scale !== spriteScale) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
    }
    if (bake) {
      spriteDark = dark;
      spriteScale = scale;
      var palettes2 = palettes || particlePaletteFrom(null);
      var palette = dark ? palettes2.dark : palettes2.light;
      sprite = createParticleSprite(doc, palette.color, void 0, false, scale);
      highlightSprite = createParticleSprite(doc, palette.highlight, palette.glow, true, scale);
    }
  }
  function frame(ts) {
    if (stopped) return;
    raf = null;
    if (!visible) return;
    if (typeof getFps === "function") {
      var fps = clampParticleFps(getFps(), PARTICLE_FPS_DEFAULT);
      if (fps !== frameFps) {
        frameFps = fps;
        frameInterval = 1e3 / fps;
      }
    }
    if (ts - lastFrame < frameInterval) {
      raf = win.requestAnimationFrame(frame);
      return;
    }
    lastFrame = ts;
    var rect = null;
    if (!observed) {
      rect = getRect();
      if (rect === null) {
        raf = win.requestAnimationFrame(frame);
        return;
      }
      box.width = rect.width;
      box.height = rect.height;
    }
    if (!(box.width > 0 && box.height > 0)) {
      if (!observed) raf = win.requestAnimationFrame(frame);
      return;
    }
    if (!startAt) startAt = ts;
    resize(box.width, box.height);
    if (!sprite || !highlightSprite) {
      raf = win.requestAnimationFrame(frame);
      return;
    }
    ctx.clearRect(0, 0, width, height);
    var elapsedSeconds = Math.max(0, (ts - startAt) / 1e3);
    for (var i = 0; i < PARTICLES.length; i += 1) {
      var p = PARTICLES[i];
      var activeElapsed = elapsedSeconds - p.phaseOffset;
      var progress = activeElapsed % p.cycleDuration / p.cycleDuration;
      if (activeElapsed < 0) continue;
      var x = interpolateParticleChannel(progress, p.xKeys);
      var y = interpolateParticleChannel(progress, p.yKeys);
      var opacity = interpolateParticleChannel(progress, p.opacityKeys);
      var particleScale = interpolateParticleChannel(progress, PARTICLE_SCALE_KEYS);
      var draw = p.highlight ? highlightSprite : sprite;
      var spriteSize = PARTICLE_SPRITE_SIZE * particleScale;
      var particleX = p.startLeft / 100 * width + x;
      var particleY = p.startTop / 100 * height + y;
      ctx.globalAlpha = opacity;
      ctx.drawImage(draw, particleX - spriteSize / 2, particleY - spriteSize / 2, spriteSize, spriteSize);
    }
    ctx.globalAlpha = 1;
    if (!inHost) {
      var leftPx = Math.round(rect.left);
      var topPx = Math.round(rect.top);
      if (lastLeft !== leftPx) {
        lastLeft = leftPx;
        canvas.style.left = leftPx + "px";
      }
      if (lastTop !== topPx) {
        lastTop = topPx;
        canvas.style.top = topPx + "px";
      }
    }
    raf = win.requestAnimationFrame(frame);
  }
  raf = win.requestAnimationFrame(frame);
  return cleanup;
}

// src/client/components.js
var React7 = __toESM(require("react"), 1);
var ReactDOM = __toESM(require("react-dom"), 1);

// src/client/think-runtime.js
var React4 = __toESM(require("react"), 1);

// src/client/react-commit.js
var React = __toESM(require("react"), 1);
function useCommittedRef(value) {
  var ref = React.useRef(value);
  var useCommitEffect = typeof document === "undefined" ? React.useEffect : React.useLayoutEffect;
  useCommitEffect(function() {
    ref.current = value;
  }, [value]);
  return ref;
}

// src/client/slider-control.js
var React3 = __toESM(require("react"), 1);

// src/client/slider-visual.js
var React2 = __toESM(require("react"), 1);
var bubbleTreeCache = { key: null, node: null };
function sliderVisualNodes(options) {
  var levels = options.levels;
  var count = levels.length;
  var index = clampNumber(options.index, 0, count - 1);
  var fraction = sliderFraction(index, count);
  var display = options.display;
  var filled = display.filled === true;
  var colorT = display.fraction;
  var vc = options.vc;
  var effectLevelColor = vc.sliderGradientFollow === false && vc.sliderGradientMode === "level";
  var effectPair = effectLevelColor ? maxPairOf(vc) : null;
  var bubbles = null;
  if (options.disabled !== true && sliderBubblesOn(vc, display)) {
    var countFade = vc.sliderBubbleCountFade === true;
    var bubbleKey = vc.sliderBubbleRhythm + "\0" + vc.sliderBubbleSpeed + "\0" + vc.sliderBubbleCount + "\0" + (countFade ? "fade" : "fixed");
    if (bubbleTreeCache.key !== bubbleKey) {
      var specs = bubblesFor({ rhythm: vc.sliderBubbleRhythm, speed: vc.sliderBubbleSpeed, count: vc.sliderBubbleCount });
      var thresholds = countFade ? bubbleRevealThresholds(specs.length) : null;
      var nodes = [];
      for (var i = 0; i < specs.length; i += 1) {
        var spec = specs[i];
        var dotStyle = { width: spec.size, height: spec.size };
        if (thresholds) dotStyle.opacity = "clamp(0, calc((var(--dts-bubble-reveal, 1) - " + thresholds[i] + ") / " + BUBBLE_REVEAL_WINDOW + "), 1)";
        nodes.push(React2.createElement(
          "span",
          {
            key: i,
            className: "dts-slider__bubble",
            // 时长与错峰延迟同乘距离因子（轨道宽 / 280，见 think-runtime），预览与会话流速一致。
            style: {
              top: spec.top,
              animationDuration: "calc(" + spec.duration + "s * var(--dts-bubble-distance, 1))",
              animationDelay: "calc(" + spec.delay + "s * var(--dts-bubble-distance, 1))"
            }
          },
          React2.createElement("span", { className: "dts-slider__bubbleDot", style: dotStyle })
        ));
      }
      bubbleTreeCache = { key: bubbleKey, node: React2.createElement("div", { className: "dts-slider__bubbles", "data-dts-part": "bubbles" }, nodes) };
    }
    bubbles = bubbleTreeCache.node;
  }
  var stops = null;
  if (vc.sliderStops) {
    var stopNodes = [];
    for (var s = 0; s < count; s += 1) {
      stopNodes.push(React2.createElement("span", {
        key: levels[s].id,
        className: "dts-slider__stop",
        "data-dts-part": "stop",
        "data-filled": filled && s <= index ? "true" : void 0,
        "data-hovered": vc.sliderStopsHoverGrow !== false && options.hoveredIndex === s ? "true" : void 0
      }));
    }
    stops = React2.createElement("div", { className: "dts-slider__stops", "data-dts-part": "stops" }, stopNodes);
  }
  return React2.createElement(
    "div",
    { key: options.visualKey, className: "dts-slider__visual", "aria-hidden": "true", "data-dts-part": "visual" },
    React2.createElement(
      "div",
      { className: "dts-slider__track", "data-dts-part": "track" },
      React2.createElement("div", { className: "dts-slider__border" }),
      React2.createElement(
        "div",
        {
          className: "dts-slider__fill",
          "data-dts-part": "fill",
          "data-max": effectPairActive(vc, display) ? "true" : void 0,
          "data-effect-level": effectLevelColor ? "true" : void 0,
          "data-overlay": filled && vc.effortMode === "gradient" ? "true" : void 0,
          style: {
            width: filled ? fillWidthCss(fraction) : "0px",
            background: filled ? mixColor(colorT, vc.effortFrom, vc.effortTo, vc.effortSpace) : void 0,
            "--dts-effect-color": effectPair ? mixColor(colorT, effectPair.from, effectPair.to, vc.effortSpace) : void 0
          }
        },
        bubbles
      )
    ),
    stops,
    React2.createElement("div", {
      className: "dts-slider__thumb",
      "data-dts-part": "thumb",
      style: { left: thumbLeftCss(fraction) }
    })
  );
}
function moveSliderVisual(root, rect, clientX, firstFilled) {
  var fraction = fractionFromClientX(rect, clientX);
  if (!root || fraction === null) return;
  root.style.setProperty("--dts-drag-left", thumbLeftCss(fraction));
  root.style.setProperty("--dts-drag-width", fraction > 0 || firstFilled ? fillWidthCss(fraction) : "0px");
  root.setAttribute("data-dts-following", "true");
  return fraction;
}
function sliderDragPosition(root, target, clientX, count, follow, firstFilled, onFraction, onDragFraction) {
  if (!target || typeof clientX !== "number") return -1;
  var rect = target.getBoundingClientRect();
  if (typeof onDragFraction === "function") {
    var dragged = fractionFromClientX(rect, clientX);
    if (dragged !== null) onDragFraction(dragged);
  }
  if (follow) {
    var fraction = moveSliderVisual(root, rect, clientX, firstFilled);
    if (fraction !== void 0) onFraction(fraction);
  }
  return indexFromClientX(rect, clientX, count);
}
function trackSliderPointer(target, pointerId, move, up, cancel) {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return function() {
  };
  var captured = false;
  if (target && target.setPointerCapture && pointerId !== null && pointerId !== void 0) {
    try {
      target.setPointerCapture(pointerId);
      captured = true;
    } catch (error) {
    }
  }
  if (!captured) {
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
  }
  var blur = function() {
    cancel({});
  };
  window.addEventListener("blur", blur);
  return function() {
    if (!captured) {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    }
    window.removeEventListener("blur", blur);
    if (captured && target.releasePointerCapture) {
      try {
        target.releasePointerCapture(pointerId);
      } catch (error) {
      }
    }
  };
}
function endSliderVisual(root) {
  if (!root || typeof root.removeAttribute !== "function") return;
  root.removeAttribute("data-dts-following");
  root.style.removeProperty("--dts-drag-left");
  root.style.removeProperty("--dts-drag-width");
}
function setMeterDragFraction(fill, fraction) {
  if (!fill || !fill.style || typeof fill.style.setProperty !== "function") return;
  if (fraction === null) {
    fill.removeAttribute("data-dts-following");
    fill.style.removeProperty("--dts-meter-drag-height");
  } else {
    fill.style.setProperty("--dts-meter-drag-height", fraction * 100 + "%");
    fill.setAttribute("data-dts-following", "true");
  }
}

// src/client/slider-control.js
function useSliderInteraction(options) {
  var latest = useCommittedRef(options);
  var activeRef = React3.useRef(null);
  var indexState = React3.useState(null);
  var hoverState = React3.useState(-1);
  var hoveredRef = React3.useRef(-1);
  function setHovered(index) {
    if (hoveredRef.current === index) return;
    hoveredRef.current = index;
    hoverState[1](index);
  }
  function clearFraction(active) {
    if (active.fractionCallback) active.fractionCallback(null);
    active.fractionCallback = null;
  }
  function matches(event, active) {
    return event.pointerId === void 0 || active.pointerId === null || event.pointerId === active.pointerId;
  }
  function stillCurrent(opts, active) {
    return opts.scopeKey === active.scopeKey && opts.motion === active.motion && opts.levelKey === active.levelKey && opts.isCurrent(active.token);
  }
  function clear(active) {
    activeRef.current = null;
    endSliderVisual(active.root);
    clearFraction(active);
    if (active.cleanup) active.cleanup();
    indexState[1](null);
    setHovered(-1);
  }
  function cancel() {
    var active = activeRef.current;
    if (!active) return;
    clear(active);
    active.onCancel();
  }
  function move(event) {
    var active = activeRef.current, opts = latest.current;
    if (!active || !matches(event, active)) return;
    if (!stillCurrent(opts, active)) {
      cancel();
      return;
    }
    var first = opts.levels[0];
    var index = sliderDragPosition(
      active.root,
      active.target,
      event.clientX,
      opts.levels.length,
      opts.motion === "follow",
      first && !isNoThoughtLevel(first),
      function(fraction) {
        if (active.fractionCallback !== opts.onFraction) {
          clearFraction(active);
          active.fractionCallback = opts.onFraction;
        }
        active.fractionCallback(fraction);
      },
      opts.onDragFraction
    );
    if (index < 0 || index === active.index) return;
    active.index = index;
    opts.onDraft(index);
    indexState[1](index);
  }
  function finish(event, commit) {
    var active = activeRef.current, opts = latest.current;
    if (!active || !matches(event, active)) return;
    if (!stillCurrent(opts, active)) {
      cancel();
      return;
    }
    if (!commit) {
      cancel();
      return;
    }
    move(event);
    if (activeRef.current !== active) return;
    var index = active.index;
    clear(active);
    if (index !== null && !latest.current.disabled) latest.current.onCommit(index);
    else active.onCancel();
  }
  function start(event) {
    var opts = latest.current;
    if (opts.stopEvents) event.stopPropagation();
    event.preventDefault();
    if (opts.disabled || activeRef.current || typeof event.button === "number" && event.button !== 0) return;
    var token = opts.begin();
    if (token === null || token === void 0) return;
    var active = {
      token,
      pointerId: event.pointerId === void 0 ? null : event.pointerId,
      scopeKey: opts.scopeKey,
      motion: opts.motion,
      levelKey: opts.levelKey,
      fractionCallback: null,
      onCancel: opts.onCancel,
      target: event.currentTarget,
      root: opts.rootRef.current,
      index: null,
      cleanup: null
    };
    activeRef.current = active;
    move(event);
    if (activeRef.current !== active) return;
    active.cleanup = trackSliderPointer(
      active.target,
      active.pointerId,
      move,
      function(e) {
        finish(e, true);
      },
      function(e) {
        finish(e, false);
      }
    );
  }
  React3.useEffect(function() {
    return function() {
      cancel();
    };
  }, [options.scopeKey, options.motion, options.levelKey]);
  return {
    index: indexState[0],
    hovered: hoverState[0],
    isDragging: function() {
      return activeRef.current !== null;
    },
    cancel,
    inputProps: {
      onPointerDown: start,
      onPointerMove: function(event) {
        var opts = latest.current;
        if (activeRef.current) {
          if (opts.stopEvents) event.stopPropagation();
          move(event);
          return;
        }
        var next = opts.disabled ? -1 : hoveredStopIndex(event.currentTarget.getBoundingClientRect(), event.clientX, event.pointerType, opts.levels.length);
        setHovered(next);
      },
      onPointerUp: function(event) {
        if (latest.current.stopEvents) event.stopPropagation();
        finish(event, true);
      },
      onPointerCancel: function(event) {
        if (latest.current.stopEvents) event.stopPropagation();
        finish(event, false);
      },
      onLostPointerCapture: function(event) {
        finish(event, false);
      },
      onPointerLeave: function() {
        setHovered(-1);
      },
      onClick: function(event) {
        if (latest.current.stopEvents) event.stopPropagation();
      },
      onDoubleClick: function(event) {
        if (latest.current.stopEvents) event.stopPropagation();
      },
      onKeyDown: function(event) {
        if (latest.current.stopEvents) event.stopPropagation();
        if (latest.current.disabled && !["Tab", "Escape"].includes(event.key)) event.preventDefault();
      },
      onKeyUp: function(event) {
        var opts = latest.current;
        if (opts.keyboardOnRelease && !opts.disabled && ["Home", "End", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown"].indexOf(event.key) >= 0) {
          (opts.onKeyboardCommit || opts.onCommit)(Number(event.currentTarget.value));
        }
      },
      onChange: function(event) {
        var opts = latest.current;
        if (!opts.disabled && !activeRef.current) (opts.onKeyboardCommit || opts.onCommit)(Number(event.currentTarget.value));
      }
    }
  };
}
function SliderControl(props) {
  return React3.createElement(
    "div",
    {
      className: "dts-slider",
      "data-dts-part": props.preview ? "preview-slider" : "slider",
      "data-disabled": props.unavailable ? "true" : "false",
      "data-dragging": props.interaction.isDragging() ? "true" : "false",
      ref: props.rootRef
    },
    sliderVisualNodes({
      visualKey: props.visualKey,
      levels: props.levels,
      index: props.index,
      display: props.display,
      disabled: props.unavailable,
      vc: props.vc,
      hoveredIndex: props.interaction.hovered
    }),
    React3.createElement("input", Object.assign({
      type: "range",
      role: "slider",
      className: "dts-range",
      "data-dts-part": props.preview ? "preview-range" : "range",
      min: 0,
      max: Math.max(0, props.levels.length - 1),
      step: 1,
      value: Math.max(0, props.index),
      "aria-disabled": props.disabled ? "true" : void 0,
      "aria-label": props.ariaLabel,
      "aria-valuetext": props.label
    }, props.interaction.inputProps))
  );
}

// src/client/think-runtime.js
var BUBBLE_REF_WIDTH_PX = 280;
function useBubbleDistanceDuration(ref, active, visualKey, host) {
  React4.useEffect(function() {
    if (active !== true) return void 0;
    var root = ref.current;
    if (!root || typeof root.style === "undefined" || typeof ResizeObserver === "undefined") return void 0;
    var apply2 = function() {
      var width = typeof root.getBoundingClientRect === "function" ? root.getBoundingClientRect().width : 0;
      if (width > 0) root.style.setProperty("--dts-bubble-distance", String(width / BUBBLE_REF_WIDTH_PX));
    };
    apply2();
    var ro = new ResizeObserver(apply2);
    ro.observe(root);
    return function() {
      ro.disconnect();
    };
  }, [ref, active, visualKey, host]);
}
function setBubbleRate(root, rate) {
  if (typeof root.querySelectorAll !== "function") return true;
  var nodes = root.querySelectorAll(".dts-slider__bubble");
  var cache = root.__dtsBubbleRate;
  var stale = !cache || cache.length !== nodes.length;
  if (!stale) {
    for (var c = 0; c < cache.length; c += 1) {
      if (cache[c].el !== nodes[c] || !cache[c].anims) {
        stale = true;
        break;
      }
    }
  }
  if (stale) {
    cache = [];
    for (var n = 0; n < nodes.length; n += 1) {
      var el = nodes[n];
      cache.push({ el, anims: typeof el.getAnimations === "function" ? el.getAnimations() : null });
    }
    root.__dtsBubbleRate = cache;
  }
  var complete = true;
  for (var i = 0; i < cache.length; i += 1) {
    var anims = cache[i].anims;
    if (!anims) {
      complete = false;
      continue;
    }
    for (var a = 0; a < anims.length; a += 1) {
      try {
        if (anims[a].playbackRate !== rate) anims[a].playbackRate = rate;
      } catch (error) {
      }
    }
  }
  return complete;
}
function applyBubbleFlow(root, cfg, sliderPct) {
  if (!root || !root.style) return true;
  var progress = bubbleFlowProgress(sliderPct, cfg.threshold);
  if (typeof root.style.setProperty === "function") {
    if (cfg.countFade) root.style.setProperty("--dts-bubble-reveal", progress.toFixed(4));
    else if (typeof root.style.removeProperty === "function") root.style.removeProperty("--dts-bubble-reveal");
  }
  if (cfg.speedFade !== true) {
    if (root.__dtsBubbleRate !== void 0) {
      var done = setBubbleRate(root, 1);
      if (done) root.__dtsBubbleRate = void 0;
      return done;
    }
    return true;
  }
  return setBubbleRate(root, bubbleFlowRate(progress));
}
function useBubbleFlow(ref, active, dragging, present, visualKey, host, vc, sliderPct) {
  var cfg = { countFade: vc.sliderBubbleCountFade === true, speedFade: vc.sliderBubbleSpeedFade === true, threshold: vc.sliderBubbleThreshold };
  var cfgKey = JSON.stringify(cfg);
  var latest = useCommittedRef({ cfg, sliderPct });
  React4.useEffect(function() {
    if (active !== true || dragging === true) return void 0;
    var root = ref.current;
    var frame = null, tries = 0;
    var run = function() {
      if (!applyBubbleFlow(root, latest.current.cfg, latest.current.sliderPct) && ++tries < 3 && typeof requestAnimationFrame === "function") frame = requestAnimationFrame(run);
    };
    run();
    return function() {
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, [ref, active, dragging, present, visualKey, host, cfgKey, sliderPct]);
  return React4.useCallback(function(fraction) {
    if (fraction === null || fraction === void 0) return;
    var current = latest.current;
    applyBubbleFlow(ref.current, current.cfg, fraction * 100);
  }, [ref]);
}
function useFloatingParticles(enabled, palette, io) {
  var paletteKey = palette.light.color + "\0" + palette.dark.color;
  var callbacks = useCommittedRef({ getRect: io.getRect, getHost: io.getHost, getDark: io.getDark, getFps: io.getFps });
  React4.useEffect(function() {
    if (enabled !== true || typeof document === "undefined") return void 0;
    var media = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    var stop = null;
    function stopParticles() {
      var current = stop;
      stop = null;
      if (current !== null) {
        try {
          current();
        } catch (error) {
        }
      }
    }
    function syncMotion() {
      if (media && media.matches) {
        stopParticles();
      } else if (stop === null) {
        var host = callbacks.current.getHost;
        stop = playFloatingParticles({
          doc: document,
          win: window,
          host: host(),
          palettes: palette,
          getRect: function() {
            return callbacks.current.getRect();
          },
          getDark: function() {
            var current = callbacks.current.getDark;
            return typeof current === "function" ? current() : readBodyDark(document);
          },
          getFps: function() {
            var current = callbacks.current.getFps;
            return typeof current === "function" ? current() : void 0;
          }
        });
      }
    }
    syncMotion();
    if (media && media.addEventListener) media.addEventListener("change", syncMotion);
    else if (media && media.addListener) media.addListener(syncMotion);
    return function() {
      if (media && media.removeEventListener) media.removeEventListener("change", syncMotion);
      else if (media && media.removeListener) media.removeListener(syncMotion);
      stopParticles();
    };
  }, [enabled, io.scopeKey, paletteKey, io.hostKey]);
}
function useReducedMotion() {
  var media = React4.useMemo(function() {
    return typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  }, []);
  var subscribe = React4.useCallback(function(listener) {
    if (!media) return function() {
    };
    if (media.addEventListener) media.addEventListener("change", listener);
    else if (media.addListener) media.addListener(listener);
    return function() {
      if (media.removeEventListener) media.removeEventListener("change", listener);
      else if (media.removeListener) media.removeListener(listener);
    };
  }, [media]);
  var snapshot = React4.useCallback(function() {
    return !!(media && media.matches);
  }, [media]);
  return React4.useSyncExternalStore(subscribe, snapshot, function() {
    return false;
  });
}
function useThinkVisual(visual, dark) {
  var reduced = useReducedMotion();
  return React4.useMemo(function() {
    return Object.assign(visualForAppearance(visual, dark), { motionReduced: reduced });
  }, [visual, dark, reduced]);
}
function useThinkEffects(options) {
  useBubbleDistanceDuration(options.sliderRef, options.sliderActive, options.sliderKey, options.sliderHost);
  var palette = React4.useMemo(function() {
    return particlePaletteFrom(options.visual);
  }, [options.visual]);
  useFloatingParticles(
    options.visual.composerParticlesOn === true && options.particleActive,
    palette,
    {
      getRect: options.getRect,
      getHost: options.getHost,
      getDark: options.getDark,
      scopeKey: options.scopeKey,
      hostKey: options.hostKey,
      getFps: function() {
        return options.visual.composerParticlesFps;
      }
    }
  );
}
function useThinkSurface(options) {
  var flowRef = React4.useRef(function() {
  });
  var interaction = useSliderInteraction(Object.assign({}, options.slider, {
    onDragFraction: function(fraction) {
      flowRef.current(fraction);
    }
  }));
  var dragging = interaction.isDragging();
  var presentation = React4.useMemo(function() {
    return options.present(interaction.index, dragging);
  }, [options.present, interaction.index, dragging]);
  flowRef.current = useBubbleFlow(
    options.slider.rootRef,
    options.effects.sliderActive,
    dragging,
    sliderBubblesOn(options.visual, presentation.display),
    options.slider.levelKey,
    options.effects.sliderHost,
    options.visual,
    presentation.display.sliderPct
  );
  var seat = seatVisualModel(options.visual, presentation.display);
  var menuTextColor = menuEffortTextColor(options.visual, presentation.display);
  useThinkEffects(Object.assign({}, options.effects, { visual: options.visual }));
  return { interaction, presentation, seat, menuTextColor };
}

// src/client/session-hooks.js
var React6 = __toESM(require("react"), 1);

// src/client/settings-store.js
var React5 = __toESM(require("react"), 1);
function subscribeSettings(listener) {
  if (typeof window === "undefined" || typeof window.addEventListener !== "function") return function() {
  };
  function onStorage(event) {
    if (event.key !== null && event.key !== SETTINGS_KEY) return;
    try {
      if (event.storageArea && event.storageArea !== localStorage) return;
    } catch (error) {
      return;
    }
    listener();
  }
  window.addEventListener(SETTINGS_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return function() {
    window.removeEventListener(SETTINGS_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
function useSettings() {
  return React5.useSyncExternalStore(subscribeSettings, readSettings, readSettings);
}

// src/client/seat-indicator.js
var SEAT_CLASS = "dts-seat";
var SEAT_METER_CLASS = "dts-seat__meter";
var SEAT_METER_FILL_CLASS = "dts-seat__meterFill";
var SEAT_METER_HTML = '<span class="' + SEAT_METER_CLASS + '" aria-hidden="true"><span class="' + SEAT_METER_FILL_CLASS + '"></span></span>';

// src/client/bridge.js
function stillInDoc(doc, el) {
  if (!el) return false;
  if (el.isConnected !== void 0) return el.isConnected === true;
  try {
    return !!(doc && doc.documentElement && doc.documentElement.contains(el));
  } catch (error) {
    return false;
  }
}
function composerFromAnchor(node) {
  var el = node;
  while (el && el.nodeType === 1) {
    if (typeof el.getAttribute === "function" && el.getAttribute("data-composer-card") !== null) return el;
    el = el.parentNode;
  }
  return null;
}
function compactText(value) {
  return typeof value === "string" ? value.replace(/\s+/g, "") : "";
}
function normalizedNames(list) {
  var out = [];
  if (!Array.isArray(list)) return out;
  for (var i = 0; i < list.length; i += 1) {
    var name = compactText(list[i]);
    if (name !== "" && out.indexOf(name) < 0) out.push(name);
  }
  return out;
}
function isSpan(el) {
  return !!el && String(el.tagName || "").toUpperCase() === "SPAN";
}
function containsMarkedModel(el) {
  return !!(el && el.querySelector && el.querySelector("[data-provider-id][data-model-id]"));
}
function containsSvg(el) {
  return !!(el && el.querySelector && el.querySelector("svg"));
}
function isOurSeatNode(el) {
  return !!(el && el.getAttribute && el.getAttribute("data-dts-part") === "seat-think");
}
function makeStyleRecord() {
  var record = null;
  function restore() {
    if (!record) return;
    if (record.style[record.prop] === record.written) record.style[record.prop] = record.original;
    record = null;
  }
  return {
    restore,
    sync: function(style, prop, value) {
      if (record && record.style !== style) restore();
      if (!record) record = { style, prop, original: style[prop] || "", written: null, requested: null };
      else if (style[prop] !== record.written) record.original = style[prop] || "";
      if (record.requested !== value || style[prop] !== record.written) {
        style[prop] = value;
        record.written = style[prop];
        record.requested = value;
      }
    }
  };
}
function firstSpanText(row) {
  try {
    var spans = row.querySelectorAll("span");
    for (var i = 0; i < spans.length; i += 1) {
      var text = spans[i].textContent;
      if (typeof text === "string" && text.length > 0) return text;
    }
  } catch (error) {
  }
  return "";
}
function findSeatEffort(doc, composer, expectedLabels) {
  if (!doc || !composer || typeof composer.querySelectorAll !== "function") return null;
  var wanted = normalizedNames(expectedLabels);
  if (wanted.length === 0) return null;
  try {
    var seats = composer.querySelectorAll('button[aria-haspopup="menu"]');
    var markedSeat = null;
    for (var s = 0; s < seats.length; s += 1) {
      if (seats[s].querySelector && seats[s].querySelector("[data-provider-id][data-model-id]")) {
        markedSeat = seats[s];
        break;
      }
    }
    if (!markedSeat && typeof doc.getElementById === "function") {
      for (var q = 0; q < seats.length; q += 1) {
        var menuId = seats[q].getAttribute && seats[q].getAttribute("aria-controls");
        var menu = menuId ? doc.getElementById(menuId) : null;
        if (menu && menu.getAttribute && menu.getAttribute("data-model-menu") !== null) {
          markedSeat = seats[q];
          break;
        }
      }
    }
    if (!markedSeat && seats.length > 1) return null;
    for (var i = 0; i < seats.length; i += 1) {
      if (markedSeat && seats[i] !== markedSeat) continue;
      var children = seats[i].children;
      var seenModel = false;
      var match = null;
      var markedModel = null;
      for (var m = 0; children && m < children.length; m += 1) {
        var candidate = children[m];
        if (!isSpan(candidate)) continue;
        if (containsMarkedModel(candidate)) {
          markedModel = candidate;
          break;
        }
      }
      for (var j = 0; children && j < children.length; j += 1) {
        var child = children[j];
        if (!isSpan(child)) continue;
        if (isOurSeatNode(child)) continue;
        if (markedModel && !seenModel) {
          if (child === markedModel) seenModel = true;
          continue;
        }
        if (!seenModel && containsSvg(child)) continue;
        var text = compactText(child.textContent);
        if (!text) continue;
        if (!seenModel) {
          seenModel = true;
          continue;
        }
        if ((child.childElementCount || 0) === 0 && wanted.indexOf(text) >= 0) match = child;
      }
      if (match !== null) return match;
    }
  } catch (error) {
    return null;
  }
  return null;
}
var warnedRowMenus = typeof WeakSet === "function" ? /* @__PURE__ */ new WeakSet() : null;
function warnRowAnchorLost(menu, seenLabels) {
  if (warnedRowMenus !== null) {
    if (warnedRowMenus.has(menu)) return;
    try {
      warnedRowMenus.add(menu);
    } catch (error) {
      return;
    }
  }
  try {
    console.warn(
      "[" + PACKAGE_ID + "] \u83DC\u5355\u5DF2\u5C55\u5F00\u4F46\u6CA1\u8BA4\u51FA\u63A8\u7406\u7B49\u7EA7\u884C\uFF08\u5B98\u65B9\u6587\u6848\u6216\u7ED3\u6784\u53EF\u80FD\u53D8\u5316\uFF0C\u6ED1\u6746\u4E0D\u6CE8\u5165\uFF09\u3002\u83DC\u5355\u73B0\u6709\u884C\u6587\u6848\uFF1A" + (seenLabels || "\u2014") + "\u3002\u8BF7\u68C0\u67E5\u5B98\u65B9\u6A21\u578B\u83DC\u5355\u53CA\u8BCD\u5178\u3002"
    );
  } catch (error) {
  }
}
var warnedScanErrors = /* @__PURE__ */ Object.create(null);
function warnScanFailed(error) {
  var message = String(error && error.message ? error.message : error);
  if (warnedScanErrors[message]) return;
  warnedScanErrors[message] = true;
  try {
    console.warn("[" + PACKAGE_ID + "] \u83DC\u5355\u626B\u63CF\u5931\u8D25\uFF0C\u672C\u8F6E\u4E0D\u6CE8\u5165\u6ED1\u6746\uFF08\u5B98\u65B9\u7ED3\u6784\u53EF\u80FD\u53D8\u5316\uFF09\uFF1A" + message);
  } catch (e) {
  }
}
function findEffortRow(doc, composer, knownSeat, effortLabel) {
  if (!doc || !composer || typeof composer.querySelectorAll !== "function") return null;
  var expected = compactText(effortLabel);
  if (!expected || expected === "menu.effort") return null;
  var seat;
  if (knownSeat) {
    if (knownSeat.getAttribute("aria-expanded") !== "true") return null;
    seat = knownSeat;
  } else {
    seat = composer.querySelector('button[aria-haspopup="menu"][aria-expanded="true"]');
  }
  if (seat === null) return null;
  var menuId = typeof seat.getAttribute === "function" ? seat.getAttribute("aria-controls") : null;
  var menu = menuId && typeof doc.getElementById === "function" ? doc.getElementById(menuId) : null;
  if (!menu) return null;
  var items = menu.querySelectorAll('button[role="menuitem"]');
  var seen = [];
  for (var j = 0; j < items.length; j += 1) {
    var raw = firstSpanText(items[j]).trim();
    var label = compactText(raw);
    if (raw !== "" && seen.length < 8) seen.push(raw);
    if (label === expected) return items[j];
  }
  if (seen.length > 0) warnRowAnchorLost(menu, seen.join(" / "));
  return null;
}
function foreignSliderIn(row) {
  try {
    var candidates = row.querySelectorAll('.ces-inline, .sse-inline, .zshs-inline, [role="slider"], input[type="range"]');
    for (var i = 0; i < candidates.length; i += 1) {
      var el = candidates[i];
      var cls = typeof el.className === "string" ? el.className : "";
      if (cls.indexOf("ces-inline") >= 0 || cls.indexOf("sse-inline") >= 0 || cls.indexOf("zshs-inline") >= 0) return true;
      if (!el.closest || !el.closest(".dts-inline")) return true;
    }
  } catch (error) {
  }
  return false;
}
var INLINE_CLASS = "dts-inline";
function createMenuBridge(options) {
  var doc = options.doc;
  var win = options.win;
  var anchor = options.anchor;
  var active = options.active;
  var onChange = options.onChange;
  var seatLabels = options.seatLabels;
  var effortLabel = options.effortLabel;
  var onComposerChange = options.onComposerChange;
  if (!doc || typeof doc.createElement !== "function") return null;
  var current = null;
  var seatMeter = null;
  var seatBtn = null;
  var lastSeatData = null;
  var seatDragFraction = null;
  var lastComposer = null;
  var lastComposerAmbience = null;
  var draftTexts = { row: null, seat: null };
  var menuTextColor = "";
  var menuTextColorEl = null;
  var menuTextColorRecord = makeStyleRecord();
  var seatTextColorRecord = makeStyleRecord();
  var seatMeterBgRecord = makeStyleRecord();
  var composerFlagHosts = {};
  var observer = null;
  var timer = null;
  var disposed = false;
  function assignDraftText(el, text) {
    var textNode = el && el.firstChild;
    if (textNode && textNode === el.lastChild && textNode.nodeType === 3) textNode.nodeValue = text;
    else el.textContent = text;
  }
  function composerOf() {
    return composerFromAnchor(anchor());
  }
  function restoreDraftText(key) {
    var record = draftTexts[key];
    if (record === null) return;
    try {
      if (record.el.textContent === record.written) assignDraftText(record.el, record.original);
    } catch (error) {
    }
    draftTexts[key] = null;
  }
  function clearDraftText() {
    restoreDraftText("row");
    restoreDraftText("seat");
  }
  function acceptDraftText() {
    draftTexts.row = null;
    draftTexts.seat = null;
  }
  function rowValue(row) {
    if (!row || !row.children) return null;
    var names = normalizedNames(typeof seatLabels === "function" ? seatLabels() : []);
    var children = row.children;
    var seenLabel = false;
    for (var i = 0; i < children.length; i += 1) {
      var child = children[i];
      if (!isSpan(child)) continue;
      if (!seenLabel) {
        seenLabel = true;
        continue;
      }
      if (names.indexOf(compactText(child.textContent)) >= 0) return child;
    }
    return null;
  }
  function draftRowValue() {
    return rowValue(current && current.row);
  }
  function restoreMenuTextColor() {
    menuTextColorRecord.restore();
    menuTextColorEl = null;
  }
  function syncMenuTextColor(row) {
    var el = menuTextColor ? rowValue(row) : null;
    if (el !== menuTextColorEl) restoreMenuTextColor();
    menuTextColorEl = el;
    if (!el || !el.style) return;
    menuTextColorRecord.sync(el.style, "color", menuTextColor);
  }
  function writeDraftText(key, el, text) {
    var record = draftTexts[key];
    if (record && record.el !== el) {
      restoreDraftText(key);
      record = null;
    }
    if (!el || typeof el.textContent !== "string") return;
    if (record === null) {
      record = { el, original: el.textContent, written: null };
      draftTexts[key] = record;
    } else if (el.textContent !== record.written) {
      record.original = el.textContent;
    }
    if (el.textContent !== text) assignDraftText(el, text);
    record.written = text;
  }
  function setDraftText(text) {
    if (disposed || typeof text !== "string" || text === "") return;
    try {
      writeDraftText("row", draftRowValue(), text);
      syncSeatLabel(text, composerOf());
    } catch (error) {
    }
  }
  function syncSeatLabel(override, composer) {
    if (disposed) return;
    if (typeof override === "string" && override !== "") {
      var el = seatMeter !== null && seatMeter.textEl ? seatMeter.textEl : findSeatEffort(doc, composer, seatLabels());
      if (el !== null) writeDraftText("seat", el, override);
    } else {
      restoreDraftText("seat");
    }
  }
  function applySeatData(data, composer) {
    try {
      syncSeatMeter(data, composer);
    } catch (seatError) {
    }
    var draft = draftTexts.row !== null ? draftTexts.row : draftTexts.seat;
    var labelOverride = draft !== null ? draft.written : data && data.labelOverride;
    try {
      syncSeatLabel(labelOverride, composer);
    } catch (seatError) {
    }
    try {
      syncSeatOrder(data, composer);
    } catch (seatError) {
      clearSeatOrder();
    }
  }
  function detach() {
    clearDraftText();
    if (current === null) return;
    var row = current.row;
    var container = current.container;
    try {
      if (container && container.parentNode) container.parentNode.removeChild(container);
    } catch (error) {
    }
    try {
      var previous = current.previous;
      if (row && row.style) {
        if (row.style.height === "auto") row.style.height = previous.height;
        if (row.style.flexWrap === "wrap") row.style.flexWrap = previous.flexWrap;
        if (row.style.paddingTop === ROW_PADDING_BLOCK) row.style.paddingTop = previous.paddingTop;
        if (row.style.paddingBottom === ROW_PADDING_BLOCK) row.style.paddingBottom = previous.paddingBottom;
      }
    } catch (error) {
    }
    current = null;
    onChange(null);
  }
  var seatOrderNodes = [];
  var seatOrderButton = null;
  function clearSeatOrder() {
    for (var i = 0; i < seatOrderNodes.length; i += 1) {
      var entry = seatOrderNodes[i];
      if (entry.node.getAttribute(entry.attr) === entry.value) entry.node.removeAttribute(entry.attr);
    }
    seatOrderNodes = [];
    if (seatOrderButton) seatOrderButton.removeAttribute("data-dts-seat-order");
    seatOrderButton = null;
  }
  function syncSeatOrder(data, composer) {
    var text = seatMeter && seatMeter.textEl;
    if (!text && data && data.order) text = findSeatEffort(doc, composer, seatLabels());
    var button = text && text.parentNode;
    var children = button && button.children;
    var model = null;
    for (var i = 0; children && i < children.length; i += 1) {
      var item = children[i];
      if (containsMarkedModel(item)) {
        model = item;
        break;
      }
    }
    if (!model && children && text) {
      var candidates = [];
      for (var j = 0; j < children.length; j += 1) {
        var child = children[j];
        if (child === text || child === (seatMeter && seatMeter.el) || !isSpan(child)) continue;
        if (containsSvg(child)) continue;
        if (compactText(child.textContent)) candidates.push(child);
      }
      if (candidates.length === 1) model = candidates[0];
    }
    if (!data || !data.order || !button || !model || model === text || typeof button.setAttribute !== "function") {
      clearSeatOrder();
      return;
    }
    var parts = [
      { node: model, attr: "data-dts-seat-part", value: "model" },
      { node: text, attr: "data-dts-seat-part", value: "effort" }
    ];
    if (seatMeter && seatMeter.el && seatMeter.el.parentNode === button) parts.push({ node: seatMeter.el, attr: "data-dts-seat-part", value: "meter" });
    for (var k = 0; k < children.length && children[k] !== model && children[k] !== text; k += 1) {
      if (children[k] !== (seatMeter && seatMeter.el)) parts.push({ node: children[k], attr: "data-dts-seat-prefix", value: "1" });
    }
    var same = seatOrderButton === button && parts.length === seatOrderNodes.length && parts.every(function(entry, index) {
      var old = seatOrderNodes[index];
      return old.node === entry.node && old.attr === entry.attr && old.value === entry.value;
    });
    if (!same) {
      clearSeatOrder();
      seatOrderButton = button;
      seatOrderNodes = parts;
      parts.forEach(function(entry) {
        entry.node.setAttribute(entry.attr, entry.value);
      });
    }
    if (button.getAttribute("data-dts-seat-order") !== data.order) button.setAttribute("data-dts-seat-order", data.order);
  }
  var SEAT_GLOW_ATTR = "data-dts-seat";
  var SEAT_GLOW2_ATTR = "data-dts-seat-glow";
  function setStyleIfChanged(style, prop, value) {
    if (style[prop] !== value) style[prop] = value;
  }
  function setAttrIfChanged(el, attr, on) {
    if (on) {
      if (el.getAttribute(attr) !== "1") el.setAttribute(attr, "1");
    } else if (el.getAttribute(attr) !== null) el.removeAttribute(attr);
  }
  function restoreSeatColor() {
    seatTextColorRecord.restore();
  }
  function releaseSeatMeter() {
    if (seatMeter === null) return;
    try {
      if (seatMeter.button) {
        seatMeter.button.removeAttribute(SEAT_GLOW_ATTR);
        seatMeter.button.removeAttribute(SEAT_GLOW2_ATTR);
      }
      restoreSeatColor();
      if (seatMeter.el && seatMeter.el.parentNode) seatMeter.el.parentNode.removeChild(seatMeter.el);
    } catch (error) {
    }
    seatMeter = null;
    seatBtn = null;
  }
  function syncSeatMeter(data, composer) {
    if (disposed) return;
    if (composer === null || !data || data.visible !== true) {
      releaseSeatMeter();
      return;
    }
    if (seatMeter !== null && (!stillInDoc(doc, seatMeter.el) || !stillInDoc(doc, seatMeter.textEl) || seatMeter.el.parentNode !== seatMeter.textEl.parentNode || typeof composer.contains === "function" && !composer.contains(seatMeter.el))) {
      releaseSeatMeter();
    }
    if (seatMeter === null) {
      var wanted = typeof seatLabels === "function" ? seatLabels() : null;
      var textEl = findSeatEffort(doc, composer, wanted);
      if (textEl === null || !textEl.parentNode) return;
      var button = textEl.closest ? textEl.closest("button") : null;
      var el = doc.createElement("span");
      el.className = SEAT_CLASS;
      el.setAttribute("data-dts-part", "seat-think");
      el.innerHTML = SEAT_METER_HTML;
      try {
        textEl.parentNode.insertBefore(el, textEl);
        seatMeter = {
          el,
          textEl,
          button
        };
        seatBtn = button;
      } catch (error) {
        return;
      }
    }
    var meterEl = seatMeter.el.lastChild;
    var fill = meterEl && meterEl.firstChild ? meterEl.firstChild : null;
    if (seatMeter.el.style) {
      setStyleIfChanged(seatMeter.el.style, "display", data.meter === false ? "none" : "");
    }
    if (fill && fill.style) {
      if (seatDragFraction !== null) setMeterDragFraction(fill, seatDragFraction);
      setStyleIfChanged(fill.style, "height", clampNumber(data.pct, 0, 100) + "%");
      seatMeterBgRecord.sync(fill.style, "background", typeof data.color === "string" ? data.color : "");
    }
    if (seatMeter.textEl.style) {
      var color = typeof data.textColor === "string" ? data.textColor : "";
      if (color === "") restoreSeatColor();
      else seatTextColorRecord.sync(seatMeter.textEl.style, "color", color);
    }
    if (seatMeter.button) {
      setAttrIfChanged(seatMeter.button, SEAT_GLOW_ATTR, data.border === true);
      setAttrIfChanged(seatMeter.button, SEAT_GLOW2_ATTR, data.glow === true);
    }
  }
  function scan() {
    if (disposed) return;
    try {
      var composer = composerOf();
      if (composer !== lastComposer) {
        lastComposer = composer;
        if (lastComposerAmbience !== null) applyComposerAmbience(lastComposerAmbience);
        if (typeof onComposerChange === "function") onComposerChange(composer);
      }
      if (composer === null) {
        detach();
        restoreMenuTextColor();
        releaseSeatMeter();
        clearSeatOrder();
        return;
      }
      applySeatData(lastSeatData, composer);
      var knownSeat = seatBtn !== null && seatBtn.isConnected === true ? seatBtn : null;
      if (active() !== true) {
        detach();
        syncMenuTextColor(menuTextColor ? findEffortRow(doc, composer, knownSeat, effortLabel && effortLabel()) : null);
        return;
      }
      if (current !== null && stillInDoc(doc, current.row) && current.row.contains(current.container) && !foreignSliderIn(current.row)) {
        syncMenuTextColor(current.row);
        return;
      }
      var row = findEffortRow(doc, composer, knownSeat, effortLabel && effortLabel());
      if (row === null) {
        detach();
        restoreMenuTextColor();
        return;
      }
      if (foreignSliderIn(row)) {
        detach();
        restoreMenuTextColor();
        return;
      }
      detach();
      var previous = {
        height: row.style.height || "",
        flexWrap: row.style.flexWrap || "",
        paddingTop: row.style.paddingTop || "",
        paddingBottom: row.style.paddingBottom || ""
      };
      row.style.height = "auto";
      row.style.flexWrap = "wrap";
      row.style.paddingTop = ROW_PADDING_BLOCK;
      row.style.paddingBottom = ROW_PADDING_BLOCK;
      var container = doc.createElement("div");
      container.className = INLINE_CLASS;
      container.setAttribute("data-dts-part", "host");
      row.appendChild(container);
      current = { row, container, previous };
      syncMenuTextColor(row);
      onChange(current);
    } catch (error) {
      warnScanFailed(error);
      try {
        detach();
      } catch (inner) {
      }
    }
  }
  function start() {
    scan();
    var MO = win && (win.MutationObserver || (typeof MutationObserver === "function" ? MutationObserver : null));
    if (typeof MO === "function") {
      try {
        var scanPending = false;
        observer = new MO(function() {
          if (scanPending) return;
          scanPending = true;
          (typeof win.requestAnimationFrame === "function" ? win.requestAnimationFrame : function(cb) {
            setTimeout(cb, 16);
          })(function() {
            scanPending = false;
            if (!disposed) scan();
          });
        });
        observer.observe(doc.body || doc.documentElement, { childList: true, subtree: true });
        return;
      } catch (error) {
        observer = null;
      }
    }
    if (win && typeof win.setInterval === "function") timer = win.setInterval(scan, 400);
  }
  function setComposerFlag(attr, on) {
    var composer = composerOf();
    var previous = composerFlagHosts[attr];
    if (previous !== void 0 && previous !== composer) {
      try {
        previous.removeAttribute(attr);
      } catch (error) {
      }
    }
    if (composer === null) {
      delete composerFlagHosts[attr];
      return;
    }
    composerFlagHosts[attr] = composer;
    try {
      setAttrIfChanged(composer, attr, on === true);
    } catch (error) {
    }
  }
  function applyComposerAmbience(flags) {
    setComposerFlag("data-dts-backdrop", flags.backdrop === true);
    setComposerFlag("data-dts-glow", flags.glow === true);
  }
  return {
    scan,
    start,
    setDraftText,
    clearDraftText,
    acceptDraftText,
    setMenuTextColor: function(color) {
      menuTextColor = typeof color === "string" ? color : "";
      if (current !== null) syncMenuTextColor(current.row);
      else if (menuTextColor === "") restoreMenuTextColor();
      else scan();
    },
    setSeatDragFraction: function(fraction) {
      seatDragFraction = fraction;
      var meter = seatMeter && seatMeter.el.lastChild;
      setMeterDragFraction(meter && meter.firstChild, fraction);
    },
    setSeatThink: function(data) {
      lastSeatData = data;
      applySeatData(data, composerOf());
    },
    setComposerAmbience: function(data) {
      lastComposerAmbience = data || {};
      applyComposerAmbience(lastComposerAmbience);
    },
    composerRect: function() {
      var composer = lastComposer !== null ? lastComposer : composerOf();
      if (!composer || typeof composer.getBoundingClientRect !== "function") return null;
      try {
        var rect = composer.getBoundingClientRect();
        return rect && rect.width > 0 ? rect : null;
      } catch (error) {
        return null;
      }
    },
    dispose: function() {
      disposed = true;
      restoreMenuTextColor();
      if (observer !== null) {
        try {
          observer.disconnect();
        } catch (error) {
        }
        observer = null;
      }
      if (timer !== null) {
        try {
          win.clearInterval(timer);
        } catch (error) {
        }
        timer = null;
      }
      releaseSeatMeter();
      clearSeatOrder();
      for (var attr in composerFlagHosts) {
        try {
          composerFlagHosts[attr].removeAttribute(attr);
        } catch (error) {
        }
      }
      composerFlagHosts = {};
      detach();
    }
  };
}

// src/client/session-hooks.js
var composerPanels = /* @__PURE__ */ new WeakMap();
function releasePanel(panel) {
  var composer = panel.composer;
  var group = composer && composerPanels.get(composer);
  if (group) {
    var index = group.indexOf(panel);
    if (index >= 0) group.splice(index, 1);
    if (group.length === 0) composerPanels.delete(composer);
    else if (index === 0) {
      group[0].primary = true;
      group[0].setPrimary(true);
    }
  }
  panel.composer = null;
  panel.primary = false;
}
function claimPanel(panel, composer) {
  var wasPrimary = panel.primary;
  if (panel.composer !== composer) {
    releasePanel(panel);
    if (composer) {
      var group = composerPanels.get(composer);
      if (!group) {
        group = [];
        composerPanels.set(composer, group);
      }
      group.push(panel);
      panel.composer = composer;
      panel.primary = group[0] === panel;
    }
  }
  if (wasPrimary !== panel.primary) panel.setPrimary(panel.primary);
  return panel.primary;
}
function usePrimaryPanel() {
  var isPrimaryState = React6.useState(false);
  var panelRef = React6.useRef(null);
  React6.useEffect(function() {
    var panel = { composer: null, primary: false, setPrimary: isPrimaryState[1] };
    panelRef.current = panel;
    return function() {
      panelRef.current = null;
      releasePanel(panel);
    };
  }, []);
  return { panelRef, isPrimary: isPrimaryState[0] };
}
function useDirectorySnapshot(ctx, sessionId) {
  var timers = React6.useMemo(function() {
    return {
      set: function(fn, ms) {
        return setTimeout(fn, ms);
      },
      clear: function(handle) {
        clearTimeout(handle);
      }
    };
  }, []);
  var access = React6.useMemo(function() {
    return ctx && sessionId !== null ? createDirectoryAccess(ctx, sessionId, timers) : null;
  }, [ctx, sessionId, timers]);
  React6.useEffect(function() {
    if (access === null) return void 0;
    access.activate();
    return function() {
      access.dispose();
    };
  }, [access]);
  var subscribe = React6.useCallback(
    function(listener) {
      return access === null ? function() {
      } : access.subscribe(listener);
    },
    [access]
  );
  var getSnapshot = React6.useCallback(
    function() {
      return access === null ? EMPTY_SNAPSHOT : access.getSnapshot();
    },
    [access]
  );
  var state = React6.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { access, state, timers };
}
function useResolvedLevels(state) {
  var levelsCacheRef = React6.useRef({ key: null, levels: [] });
  var liveLevels = React6.useMemo(function() {
    return levelsOf(state);
  }, [state]);
  var liveLevelKey = modelKeyOf(state);
  var levels = resolveLevels(liveLevels, liveLevelKey, levelsCacheRef.current, state.status);
  return { levels, levelCount: levels.length, liveLevelKey };
}
function subscribeHostAppearance(listener) {
  if (typeof document === "undefined" || !document.body || typeof MutationObserver === "undefined") return function() {
  };
  var observer = new MutationObserver(listener);
  observer.observe(document.body, { attributes: true, attributeFilter: [HOST_DARK_ATTR] });
  return function() {
    observer.disconnect();
  };
}
function hostAppearanceSnapshot() {
  return readBodyDark();
}
function useSessionVisual() {
  var settings = useSettings();
  var hostDark = React6.useSyncExternalStore(subscribeHostAppearance, hostAppearanceSnapshot, function() {
    return false;
  });
  var baseVc = effectiveVisual(settings);
  var vc = useThinkVisual(baseVc, hostDark);
  return { baseVc, vc };
}
function useFallbackIndex(committedIndex, levelCount) {
  var lastValidIndexRef = React6.useRef(-1);
  if (committedIndex >= 0) lastValidIndexRef.current = committedIndex;
  var midIndex = Math.max(0, Math.floor((levelCount - 1) / 2));
  var lastIdx = lastValidIndexRef.current;
  return lastIdx >= 0 && lastIdx < levelCount ? lastIdx : midIndex;
}
function useMenuBridge(options) {
  var hostState = React6.useState(null);
  var composerState = React6.useState(null);
  var setComposerHost = composerState[1];
  var bridgeRef = React6.useRef(null);
  React6.useEffect(function() {
    if (options.sessionId === null || !options.ctx) return void 0;
    var bridge = createMenuBridge({
      doc: typeof document === "undefined" ? null : document,
      win: typeof window === "undefined" ? null : window,
      anchor: function() {
        var panel = options.panelRef.current, anchor = options.anchorRef.current;
        return panel && claimPanel(panel, composerFromAnchor(anchor)) ? anchor : null;
      },
      active: function() {
        return options.menuActiveRef.current === true;
      },
      onChange: function(next) {
        if (next === null && options.handlers.current.isDragging()) options.handlers.current.cancelDragAndPending();
        hostState[1](next);
      },
      onComposerChange: function(next) {
        setComposerHost(next);
      },
      seatLabels: function() {
        return options.seatNamesRef.current;
      },
      effortLabel: function() {
        return t("\u601D\u8003\u6863\u4F4D");
      }
    });
    if (bridge === null) return void 0;
    bridgeRef.current = bridge;
    bridge.start();
    bridge.setMenuTextColor(options.menuTextColorRef.current);
    bridge.setSeatThink(options.seatModelRef.current);
    bridge.setComposerAmbience(options.ambienceDataRef.current);
    return function() {
      bridgeRef.current = null;
      bridge.dispose();
    };
  }, [options.ctx, options.sessionId]);
  React6.useEffect(function() {
    if (bridgeRef.current !== null) bridgeRef.current.scan();
  }, [options.levelCount, options.vc.sliderOn, options.isPrimary]);
  return { bridgeRef, host: hostState[0], composerHost: composerState[0] };
}
function useBridgePush(bridgeRef, deps, apply2) {
  React6.useEffect(function() {
    if (bridgeRef.current === null) return;
    apply2(bridgeRef.current);
  }, deps);
}
function useLevelCommit(options) {
  var optimisticState = React6.useState(null);
  var errorState = React6.useState(null);
  var busyState = React6.useState(false);
  var commitController = React6.useMemo(function() {
    return createCommitController(options.access, options.timers, function(patch) {
      if (Object.prototype.hasOwnProperty.call(patch, "optimistic")) optimisticState[1](patch.optimistic);
      if (Object.prototype.hasOwnProperty.call(patch, "error")) errorState[1](patch.error);
      if (Object.prototype.hasOwnProperty.call(patch, "busy")) busyState[1](patch.busy);
    });
  }, [options.access, options.timers]);
  React6.useEffect(function() {
    commitController.start(function() {
      options.cancelRef.current();
    });
    return function() {
      commitController.dispose();
    };
  }, [commitController]);
  var commitIndex = React6.useCallback(function(index) {
    var level = options.levelsRef.current[index];
    if (level) commitController.send(level);
  }, [commitController]);
  React6.useEffect(function() {
    commitController.acknowledge(options.effectiveId);
  }, [commitController, options.effectiveId, optimisticState[0]]);
  return { optimistic: optimisticState[0], errorText: errorState[0], busy: busyState[0], commitIndex };
}
function useDragSession(options) {
  var pendingDragState = React6.useState(null);
  var pendingDrag = pendingDragState[0];
  var setPendingDrag = pendingDragState[1];
  var pendingDragRef = React6.useRef(null);
  pendingDragRef.current = pendingDrag;
  var pendingDragIndex = pendingDrag !== null && pendingDrag.modelKey === options.liveLevelKey ? indexOfLevel(options.levels, pendingDrag.id) : -1;
  var pendingDragLevel = pendingDragIndex >= 0 ? options.levels[pendingDragIndex] : null;
  function clearPending() {
    if (pendingDragRef.current === null) return;
    pendingDragRef.current = null;
    setPendingDrag(null);
    if (options.bridgeRef.current !== null) options.bridgeRef.current.clearDraftText();
  }
  function cancelDragAndPending() {
    options.interactionRef.current.cancel();
    clearPending();
  }
  function beginSessionDrag() {
    clearPending();
    return options.access ? modelKeyOf(options.access.getSnapshot()) : null;
  }
  function commitSessionDrag(index) {
    var level = !options.disabledRef.current ? options.levelsRef.current[index] : null;
    var key = options.access ? modelKeyOf(options.access.getSnapshot()) : null;
    if (level && level.id !== options.effectiveId && key !== null) {
      var pending = { modelKey: key, id: level.id };
      pendingDragRef.current = pending;
      setPendingDrag(pending);
    } else clearPending();
    if (level) options.commitIndex(index);
  }
  return {
    pendingDrag,
    pendingDragRef,
    pendingDragLevel,
    setPendingDrag,
    cancelDragAndPending,
    beginSessionDrag,
    commitSessionDrag
  };
}
function usePendingDragResolve(options) {
  React6.useEffect(function() {
    if (options.pendingDrag === null) return;
    var currentModel = modelKeyOf(options.state);
    var confirmed = currentModel !== null && currentModel === options.pendingDrag.modelKey && options.effectiveId === options.pendingDrag.id;
    var abandoned = currentModel !== null && currentModel !== options.pendingDrag.modelKey || options.optimistic === null && options.busy !== true;
    if (!confirmed && !abandoned) return;
    options.pendingDragRef.current = null;
    if (options.bridgeRef.current !== null) {
      if (confirmed && typeof options.bridgeRef.current.acceptDraftText === "function") options.bridgeRef.current.acceptDraftText();
      else options.bridgeRef.current.clearDraftText();
    }
    options.setPendingDrag(null);
  }, [options.pendingDrag, options.state, options.effectiveId, options.optimistic, options.busy]);
}

// src/client/components.js
function HighSpeedPanel(props) {
  return React7.createElement(HighSpeedPanelInner, Object.assign({}, props, { key: props.sessionId || "" }));
}
function HighSpeedPanelInner(props) {
  var ctx = props.__ctx;
  var sessionId = typeof props.sessionId === "string" ? props.sessionId : null;
  var primary = usePrimaryPanel();
  var directory = useDirectorySnapshot(ctx, sessionId);
  var access = directory.access, state = directory.state;
  var resolved = useResolvedLevels(state);
  var levels = resolved.levels, levelCount = resolved.levelCount, liveLevelKey = resolved.liveLevelKey;
  var visual = useSessionVisual();
  var baseVc = visual.baseVc, vc = visual.vc;
  var menuSliderActive = vc.sliderOn === true && levelCount > 1;
  var anchorRef = React7.useRef(null);
  var levelsRef = React7.useRef(levels);
  var menuActiveRef = React7.useRef(true);
  var seatNamesRef = React7.useRef([]);
  var menuTextColorRef = React7.useRef("");
  var seatModelRef = React7.useRef(null);
  var ambienceDataRef = React7.useRef({ backdrop: false, glow: false });
  var disabledRef = React7.useRef(false);
  var handlersRef = React7.useRef(null);
  var cancelRef = React7.useRef(function() {
  });
  var interactionRef = React7.useRef(null);
  levelsRef.current = levels;
  menuActiveRef.current = menuSliderActive;
  var effectiveId = effectiveEffortId(state);
  var bridge = useMenuBridge({
    ctx,
    sessionId,
    panelRef: primary.panelRef,
    anchorRef,
    menuActiveRef,
    handlers: handlersRef,
    seatNamesRef,
    menuTextColorRef,
    seatModelRef,
    ambienceDataRef,
    levelCount,
    vc,
    isPrimary: primary.isPrimary
  });
  var bridgeRef = bridge.bridgeRef, host = bridge.host, composerHost = bridge.composerHost;
  var committed = useLevelCommit({ access, timers: directory.timers, levelsRef, effectiveId, cancelRef });
  var drag = useDragSession({
    access,
    levels,
    levelsRef,
    liveLevelKey,
    effectiveId,
    disabledRef,
    bridgeRef,
    interactionRef,
    commitIndex: committed.commitIndex
  });
  cancelRef.current = drag.cancelDragAndPending;
  var fallbackIndex = useFallbackIndex(indexOfLevel(levels, effectiveId), levelCount);
  var menuSliderRef = React7.useRef(null);
  var sliderUnavailable = levelCount < 2;
  var sliderDisabled = committed.busy === true || state.pending != null || sliderUnavailable;
  disabledRef.current = sliderDisabled;
  var retainedLabel = state && typeof state.retainedEffort === "string" ? state.retainedEffort : "";
  var sliderVisualKey = JSON.stringify([liveLevelKey, levels.map(function(level) {
    return level.id;
  })]);
  var presentSession = React7.useCallback(function(index, dragging) {
    var draft = dragging && index !== null && host !== null ? levels[index] : null;
    var result = effortPresentation(levels, effectiveId, committed.optimistic, fallbackIndex, draft ? draft.id : null, retainedLabel);
    result.draft = draft;
    return result;
  }, [levels, effectiveId, committed.optimistic, fallbackIndex, retainedLabel, host]);
  var surface = useThinkSurface({
    visual: vc,
    present: presentSession,
    slider: {
      levels,
      levelKey: sliderVisualKey,
      motion: vc.sliderMotion,
      rootRef: menuSliderRef,
      scopeKey: host,
      disabled: sliderDisabled,
      stopEvents: true,
      keyboardOnRelease: true,
      begin: drag.beginSessionDrag,
      isCurrent: function(key) {
        return access !== null && modelKeyOf(access.getSnapshot()) === key;
      },
      onDraft: function(index) {
        var level = levelsRef.current[index];
        if (level && bridgeRef.current !== null) bridgeRef.current.setDraftText(level.name);
      },
      onFraction: function(fraction) {
        if (bridgeRef.current !== null) bridgeRef.current.setSeatDragFraction(fraction);
      },
      onCancel: function() {
        if (bridgeRef.current !== null) bridgeRef.current.clearDraftText();
      },
      onCommit: drag.commitSessionDrag,
      onKeyboardCommit: committed.commitIndex
    },
    effects: {
      sliderRef: menuSliderRef,
      sliderActive: host !== null && menuSliderActive,
      sliderKey: sliderVisualKey,
      sliderHost: host,
      particleActive: primary.isPrimary === true && composerHost !== null,
      getRect: function() {
        return bridgeRef.current !== null ? bridgeRef.current.composerRect() : null;
      },
      getHost: function() {
        return composerHost;
      },
      scopeKey: sessionId,
      getDark: readBodyDark,
      hostKey: composerHost
    }
  });
  var interaction = surface.interaction;
  var presentation = surface.presentation;
  var display = presentation.display;
  interactionRef.current = interaction;
  handlersRef.current = { isDragging: interaction.isDragging, cancelDragAndPending: drag.cancelDragAndPending };
  menuTextColorRef.current = surface.menuTextColor;
  useBridgePush(bridgeRef, [vc, display], function(bridge2) {
    bridge2.setMenuTextColor(menuTextColorRef.current);
  });
  var defaultLevelLabel = t("\u9ED8\u8BA4\u6863\u4F4D");
  var displayLabel = presentation.isDefault ? defaultLevelLabel : display.label;
  var seatNames = React7.useMemo(function() {
    var names = ["Default", defaultLevelLabel, retainedLabel];
    for (var n = 0; n < levels.length; n += 1) {
      if (levels[n] && typeof levels[n].name === "string" && levels[n].name.length > 0) names.push(levels[n].name);
    }
    return names;
  }, [levels, defaultLevelLabel, retainedLabel]);
  seatNamesRef.current = seatNames;
  var seatModel = surface.seat;
  seatModel.visible = seatModel.visible && levelCount > 0;
  seatModel.labelOverride = presentation.draft ? presentation.draft.name : drag.pendingDragLevel ? drag.pendingDragLevel.name : "";
  seatModelRef.current = seatModel;
  useBridgePush(bridgeRef, [vc, levelCount, presentation], function(bridge2) {
    var data = seatModelRef.current;
    if (!interaction.isDragging() && drag.pendingDragRef.current === null && data.labelOverride) {
      data = Object.assign({}, data, { labelOverride: "" });
    }
    bridge2.setSeatThink(data);
  });
  usePendingDragResolve({
    pendingDrag: drag.pendingDrag,
    pendingDragRef: drag.pendingDragRef,
    setPendingDrag: drag.setPendingDrag,
    bridgeRef,
    state,
    effectiveId,
    optimistic: committed.optimistic,
    busy: committed.busy
  });
  React7.useEffect(function() {
    applyThemeVars(baseVc);
  }, [baseVc]);
  ambienceDataRef.current = { backdrop: vc.composerBorderOn === true, glow: vc.composerGlowOn === true };
  useBridgePush(bridgeRef, [vc.composerBorderOn, vc.composerGlowOn], function(bridge2) {
    bridge2.setComposerAmbience(ambienceDataRef.current);
  });
  var menuUi = null;
  if (host !== null && host.container && menuSliderActive) {
    menuUi = ReactDOM.createPortal(
      React7.createElement(
        "div",
        { className: "dts-inline", "data-dts-part": "root" },
        React7.createElement(SliderControl, {
          rootRef: menuSliderRef,
          interaction,
          levels,
          index: presentation.index,
          display,
          vc,
          ariaLabel: t("\u601D\u8003\u6863\u4F4D"),
          label: displayLabel,
          disabled: sliderDisabled,
          unavailable: sliderUnavailable,
          visualKey: sliderVisualKey
        }),
        committed.errorText !== null ? React7.createElement("div", { className: "dts-error", "data-dts-part": "error", role: "status" }, committed.errorText) : null
      ),
      host.container
    );
  }
  return React7.createElement("span", {
    ref: anchorRef,
    hidden: true,
    "data-dts-part": "anchor",
    "aria-hidden": "true"
  }, menuUi);
}

// src/client/settings-card.js
var React13 = __toESM(require("react"), 1);

// src/client/preview.js
var React11 = __toESM(require("react"), 1);
var UI2 = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);

// src/client/preview-host-styles.js
function sheetClasses(doc, owner, filename, required) {
  if (!doc || typeof doc.querySelectorAll !== "function") return null;
  var sheets = doc.querySelectorAll('style[data-plugin="' + owner + '"][data-path]');
  for (var i = 0; i < sheets.length; i += 1) {
    var path = sheets[i].getAttribute("data-path") || "";
    if (path !== filename && !path.endsWith("/" + filename)) continue;
    var groups = /* @__PURE__ */ Object.create(null);
    var pattern = /\.((?:\\[0-9a-fA-F]{1,6}\s?|\\.|[a-zA-Z0-9_-])+)/g;
    var match;
    while (match = pattern.exec(sheets[i].textContent || "")) {
      var name = match[1].replace(/\\([0-9a-fA-F]{1,6})\s?|\\(.)/g, function(_, hex, character) {
        var code = hex ? parseInt(hex, 16) : 0;
        return hex ? code > 0 && code <= 1114111 ? String.fromCodePoint(code) : "\uFFFD" : character;
      });
      var split = name.lastIndexOf("_");
      if (split < 1) continue;
      var prefix = name.slice(0, split);
      (groups[prefix] || (groups[prefix] = /* @__PURE__ */ Object.create(null)))[name.slice(split + 1)] = name;
    }
    var candidates = Object.keys(groups).filter(function(prefix2) {
      return required.every(function(key) {
        return !!groups[prefix2][key];
      });
    });
    if (candidates.length === 1) return groups[candidates[0]];
  }
  return null;
}
function modelPreviewClasses(doc) {
  return sheetClasses(
    doc,
    "@deepseek-ai/dsh-client-ui-model-selection",
    "ModelSelect.module.css",
    ["menu", "settingsMenu", "trigger", "triggerLabel", "cell", "cellLabel", "cellValue"]
  );
}
function modelOrderClasses(doc) {
  return sheetClasses(
    doc,
    "@deepseek-ai/dsh-client-ui-settings-models",
    "ModelsSection.module.css",
    ["modelEntry", "modelRow", "modelSummary", "modelSummaryId", "modelGrip"]
  );
}
function composerPreviewClasses(doc) {
  return sheetClasses(
    doc,
    "@deepseek-ai/dsh-client-ui-conversation",
    "InputBar.module.css",
    ["card", "scroll", "grow", "input", "placeholder", "row", "tools", "modes", "trailing", "add", "primary"]
  );
}

// src/client/host-style-observer.js
var observers = /* @__PURE__ */ new WeakMap();
function observeHostStyles(doc, listener) {
  if (!doc || !doc.head) return function() {
  };
  var Observer = doc.defaultView && doc.defaultView.MutationObserver;
  if (!Observer && typeof MutationObserver !== "undefined") Observer = MutationObserver;
  if (!Observer) return function() {
  };
  var shared = observers.get(doc);
  if (!shared) {
    shared = { listeners: /* @__PURE__ */ new Set(), timer: null, observer: null };
    shared.observer = new Observer(function() {
      if (shared.listeners.size === 0) return;
      if (shared.timer !== null) clearTimeout(shared.timer);
      shared.timer = setTimeout(function() {
        shared.timer = null;
        var failed = false, firstError;
        Array.from(shared.listeners).forEach(function(entry2) {
          if (!shared.listeners.has(entry2)) return;
          try {
            entry2.listener();
          } catch (error) {
            if (!failed) {
              failed = true;
              firstError = error;
            }
          }
        });
        if (failed) throw firstError;
      }, 150);
    });
    shared.observer.observe(doc.head, { childList: true, subtree: true, characterData: true });
    observers.set(doc, shared);
  }
  var entry = { listener };
  shared.listeners.add(entry);
  return function() {
    if (!shared.listeners.delete(entry) || shared.listeners.size !== 0) return;
    shared.observer.disconnect();
    if (shared.timer !== null) clearTimeout(shared.timer);
    observers.delete(doc);
  };
}

// src/client/observable.js
var React8 = __toESM(require("react"), 1);
var EMPTY_SOURCE = Object.freeze({ subscribe: function() {
  return function() {
  };
}, getSnapshot: function() {
  return void 0;
} });
function useSource(source, fallback) {
  var target = source && typeof source.subscribe === "function" && typeof source.getSnapshot === "function" ? source : EMPTY_SOURCE;
  var value = React8.useSyncExternalStore(
    React8.useCallback(function(fn) {
      return target.subscribe(fn);
    }, [target]),
    React8.useCallback(function() {
      return target.getSnapshot();
    }, [target]),
    function() {
      return void 0;
    }
  );
  return value === void 0 ? fallback : value;
}

// src/client/preview-session.js
var React9 = __toESM(require("react"), 1);
var EMPTY_LIST = Object.freeze({ byId: {} });
function usePreviewSession(ctx) {
  var list = useSource(ctx && ctx.sessions && ctx.sessions.list, EMPTY_LIST);
  var rows = list && list.byId ? Object.values(list.byId) : [];
  var previous = React9.useRef(null);
  function isMain(row) {
    return row && row.retainedBy && row.retainedBy.mainView > 0;
  }
  var main = rows.find(function(row) {
    return isMain(row) && row.id === previous.current;
  }) || rows.find(isMain);
  var id = main && main.id;
  previous.current = id || null;
  var binding = null;
  try {
    if (id && ctx && ctx.sessions) binding = ctx.sessions.binding(id);
  } catch (error) {
  }
  var access = React9.useMemo(function() {
    if (!binding || !id || !ctx || !ctx.modelDirectories) return null;
    return createDirectoryAccess(ctx, id, { set: function(fn, ms) {
      return setTimeout(fn, ms);
    }, clear: function(handle) {
      clearTimeout(handle);
    } });
  }, [ctx, binding, id]);
  React9.useEffect(function() {
    if (!access) return void 0;
    access.activate();
    return function() {
      access.dispose();
    };
  }, [access]);
  var snapshot = useSource(access, null);
  var model = modelOf(snapshot);
  var session = binding && binding.session;
  var planSource = null;
  try {
    if (session && session.projections) planSource = session.projections.faceOf("plan");
  } catch (error) {
  }
  var plan = useSource(planSource, void 0);
  var planActive = !!(plan && (plan.pending ? !plan.active : plan.active));
  return {
    id,
    session,
    planActive,
    model,
    providerId: snapshot && snapshot.current && snapshot.current.provider,
    modelName: model && model.name,
    modelLoading: !model && snapshot && snapshot.status === "loading"
  };
}
function officialEntry(ctx, slot, module2) {
  try {
    var entries = ctx && ctx.slots && typeof ctx.slots.entries === "function" ? ctx.slots.entries(slot) : [];
    return entries.find(function(entry) {
      return entry.module === module2 && entry.component;
    }) || null;
  } catch (error) {
    return null;
  }
}
var ControlBoundary = class extends React9.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
};
var controlEpoch = 0;
function OfficialSessionControl(props) {
  var ctx = props.ctx, info = props.session;
  var slots = ctx && ctx.slots;
  React9.useSyncExternalStore(
    React9.useCallback(function(fn) {
      return slots && typeof slots.subscribe === "function" ? slots.subscribe(props.slot, fn) : function() {
      };
    }, [slots, props.slot]),
    React9.useCallback(function() {
      return slots && typeof slots.getVersion === "function" ? slots.getVersion(props.slot) : 0;
    }, [slots, props.slot]),
    function() {
      return 0;
    }
  );
  var entry = officialEntry(ctx, props.slot, props.module);
  var identity = React9.useMemo(function() {
    controlEpoch += 1;
    return controlEpoch;
  }, [entry, info.id, info.session]);
  var injected = React9.useMemo(function() {
    try {
      return entry && typeof entry.inject === "function" && info.id ? entry.inject(info.id) : null;
    } catch (error) {
      return null;
    }
  }, [entry, info.id, info.session]);
  if (!entry || !info.session || !ctx.locale || typeof ctx.locale.bind !== "function") return null;
  var t2;
  try {
    t2 = ctx.locale.bind(entry.locale);
  } catch (error) {
    return null;
  }
  var session = info.session;
  function useProjection(key, selector) {
    var source;
    try {
      source = session.projections.faceOf(key);
    } catch (error) {
      source = EMPTY_SOURCE;
    }
    var value = useSource(source, void 0);
    return typeof selector === "function" ? selector(value) : value;
  }
  function usePermissionCatalog(selector) {
    var value = useSource(injected && injected.hooks && injected.hooks.permissionCatalog, { value: null });
    return typeof selector === "function" ? selector(value) : value;
  }
  var Component2 = entry.component;
  return React9.createElement(ControlBoundary, { key: identity }, React9.createElement(
    "span",
    {
      "data-plugin": props.module,
      onClickCapture: function(event) {
        event.preventDefault();
        event.stopPropagation();
      },
      onKeyDownCapture: function(event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
        }
      }
    },
    React9.createElement(Component2, {
      locked: false,
      useProjection,
      usePermissionCatalog,
      t: t2,
      select: function() {
        return Promise.resolve(false);
      },
      exitPlanMode: function() {
        return Promise.resolve(null);
      }
    })
  ));
}

// src/client/settings-row.js
var React10 = __toESM(require("react"), 1);
var UI = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);
function SwitchRow(props) {
  return React10.createElement(
    "div",
    { key: props.k, className: "dts-card__opt", "data-dts-key": props.k },
    React10.createElement("span", { onClick: function() {
      props.onChange(!props.checked);
    } }, props.label),
    React10.createElement(UI.Switch, { checked: props.checked, onChange: props.onChange, label: props.label })
  );
}
function fieldRow(props, control) {
  return React10.createElement(
    "div",
    { className: "dts-card__field", key: props.k },
    React10.createElement("span", null, props.label),
    control
  );
}
function SegmentRow(props) {
  return fieldRow(props, React10.createElement(
    "div",
    { className: "dts-card__segments", role: "group", "aria-label": props.aria || props.label },
    props.options.map(function(option) {
      var selected = option.value === props.value;
      return React10.createElement(UI.Button, {
        key: option.value,
        type: "button",
        size: "sm",
        variant: selected ? "primary" : "outline",
        "aria-pressed": selected,
        onClick: function() {
          props.onChange(option.value);
        }
      }, option.label);
    })
  ));
}
function RangeRow(props) {
  return React10.createElement(
    "div",
    Object.assign({ className: "dts-card__rowCol", key: props.k }, props.attrs || {}),
    React10.createElement(
      "div",
      { className: "dts-card__rowHead" },
      React10.createElement("span", null, props.label),
      React10.createElement("span", { className: "dts-card__val" }, props.format ? props.format(props.value) : String(props.value))
    ),
    React10.createElement("input", {
      type: "range",
      className: "dts-card__range",
      min: props.min,
      max: props.max,
      step: props.step,
      value: props.value,
      "aria-label": props.aria || props.label,
      onChange: function(event) {
        props.onChange(Number(event.currentTarget.value));
      }
    })
  );
}
function ColorInput(props) {
  var textState = React10.useState(props.value);
  var text = textState[0];
  var setText = textState[1];
  React10.useEffect(function() {
    setText(props.value);
  }, [props.value]);
  var HEX3_RE = /^[0-9a-fA-F]{3}$/;
  function stripped(raw) {
    return raw.trim().replace(/^#/, "");
  }
  function fullHex(raw) {
    var hex = stripped(raw);
    return isValidHex("#" + hex) ? "#" + hex.toLowerCase() : null;
  }
  function hexDraftOk(raw) {
    var hex = stripped(raw);
    return HEX3_RE.test(hex) || isValidHex("#" + hex);
  }
  function finish() {
    var hex = stripped(text);
    if (HEX3_RE.test(hex)) hex = hex.replace(/./g, function(ch) {
      return ch + ch;
    });
    var next = fullHex(hex);
    setText(next || props.value);
    if (next && next !== props.value) props.onChange(next);
  }
  var swatch = React10.createElement("input", {
    type: "color",
    className: "dts-card__swatch",
    value: props.value,
    "aria-label": props.label,
    onChange: function(event) {
      setText(event.currentTarget.value);
      props.onChange(event.currentTarget.value);
    }
  });
  return React10.createElement(UI.Input, {
    type: "text",
    className: "dts-card__color",
    icon: swatch,
    value: text,
    "aria-label": props.label,
    "aria-invalid": text !== "" && !hexDraftOk(text) || void 0,
    spellCheck: false,
    autoComplete: "off",
    placeholder: "#RRGGBB",
    onChange: function(event) {
      var raw = event.currentTarget.value;
      setText(raw);
      var next = fullHex(raw);
      if (next && next !== props.value) props.onChange(next);
    },
    onBlur: finish,
    onKeyDown: function(event) {
      if (event.key === "Enter") event.currentTarget.blur();
    }
  });
}
function ColorRow(props) {
  return fieldRow(props, React10.createElement(ColorInput, { value: props.value, label: props.aria || props.label, onChange: props.onChange }));
}
function ColorPairRow(props) {
  return fieldRow(props, React10.createElement(
    "span",
    { className: "dts-card__colorPair" },
    props.values.map(function(item, index) {
      return React10.createElement(ColorInput, { key: item.k, value: item.value, label: ariaOf(props.aria || props.label, index === 0 ? "\u8D77\u59CB\u8272" : "\u7ED3\u675F\u8272"), onChange: item.onChange });
    })
  ));
}
function ColorGrid(props) {
  var pair = props.light.items.length > 1;
  var cell = function(name, side) {
    var row = { k: side.k, label: t(name), aria: ariaOf(props.aria, name) };
    return pair ? React10.createElement(ColorPairRow, Object.assign({}, row, { values: side.items })) : React10.createElement(ColorRow, Object.assign({}, row, side.items[0]));
  };
  return React10.createElement(
    "div",
    { className: "dts-card__colorGrid" + (pair ? " dts-card__colorGrid--pairs" : ""), key: props.k },
    [cell("\u6D45\u8272", props.light), cell("\u6DF1\u8272", props.dark)]
  );
}
function Section(props) {
  return React10.createElement(
    "div",
    { className: "dts-card__section", key: props.k },
    React10.createElement("div", { className: "dts-card__sectionTitle" }, props.title),
    props.children
  );
}
function Group(props) {
  return React10.createElement("div", { className: "dts-card__group", key: props.k }, props.children);
}
function InlineGrid(props) {
  return React10.createElement("div", { className: "dts-card__inlineGrid", key: props.k }, props.children);
}
function Grid(props) {
  return React10.createElement("div", { className: "dts-card__grid", key: props.k }, props.children);
}

// src/client/preview.js
var PREVIEW_LEVEL_NAMES = ["Low", "Medium", "High", "Max", "Ultra", "Extreme"];
var PREVIEW_LEVELS_MIN = 1;
var PREVIEW_LEVELS_MAX = 6;
function clampPreviewCount(value) {
  var numeric = Number(value);
  return Number.isFinite(numeric) ? clampNumber(Math.round(numeric), PREVIEW_LEVELS_MIN, PREVIEW_LEVELS_MAX) : PREVIEW_LEVELS_MIN;
}
function makePreviewLevels(count) {
  var total = clampPreviewCount(count);
  var out = [{ id: "off", name: "Off" }];
  for (var i = 0; i < total; i += 1) out.push({ id: "lvl" + (i + 1), name: PREVIEW_LEVEL_NAMES[i] });
  return out;
}
function officialPreviewTokens(doc, win, dark) {
  var light = {}, darkTokens = {};
  function collect(rules) {
    for (var i2 = 0; rules && i2 < rules.length; i2 += 1) {
      var rule = rules[i2];
      if (rule.cssRules && !rule.style) {
        if (rule.media && win && win.matchMedia && !win.matchMedia(rule.conditionText || rule.media.mediaText).matches) continue;
        if (rule.conditionText && !rule.media && typeof CSS !== "undefined" && CSS.supports && !CSS.supports(rule.conditionText)) continue;
        collect(rule.cssRules);
        continue;
      }
      if (!rule.style || !rule.selectorText) continue;
      if (rule.selectorText.indexOf("body") < 0) continue;
      var selectors = rule.selectorText.split(",").map(function(s) {
        return s.trim();
      });
      var isLight = selectors.indexOf("body") >= 0;
      var isDark = selectors.indexOf("body[" + HOST_DARK_ATTR + "]") >= 0 || selectors.indexOf("body[" + HOST_DARK_ATTR + '=""]') >= 0;
      if (!isLight && !isDark) continue;
      for (var j = 0; j < rule.style.length; j += 1) {
        var name = rule.style[j];
        if (name.indexOf("--dsw-") !== 0) continue;
        if (isLight) light[name] = rule.style.getPropertyValue(name).trim();
        if (isDark) darkTokens[name] = rule.style.getPropertyValue(name).trim();
      }
    }
  }
  var sheets = doc && doc.styleSheets;
  for (var i = 0; sheets && i < sheets.length; i += 1) {
    try {
      collect(sheets[i].cssRules);
    } catch (error) {
    }
  }
  return dark ? Object.assign(light, darkTokens) : light;
}
function usePreviewAppearance(mode) {
  var system = React11.useState(function() {
    return typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)").matches : false;
  });
  React11.useEffect(function() {
    if (typeof window === "undefined" || !window.matchMedia) return void 0;
    var media = window.matchMedia("(prefers-color-scheme: dark)");
    var update = function() {
      system[1](media.matches);
    };
    update();
    if (media.addEventListener) media.addEventListener("change", update);
    else if (media.addListener) media.addListener(update);
    return function() {
      if (media.removeEventListener) media.removeEventListener("change", update);
      else if (media.removeListener) media.removeListener(update);
    };
  }, []);
  var dark = mode === "dark" || mode === "system" && system[0];
  var tokenState = React11.useState({});
  var stylesState = React11.useState({ model: null, composer: null });
  React11.useEffect(function() {
    if (typeof document === "undefined") return void 0;
    var update = function() {
      tokenState[1](officialPreviewTokens(document, typeof window !== "undefined" ? window : null, dark));
      stylesState[1]({ model: modelPreviewClasses(document), composer: composerPreviewClasses(document) });
    };
    update();
    return observeHostStyles(document, update);
  }, [dark]);
  return { dark, tokens: tokenState[0], hostStyles: stylesState[0] };
}
function SliderPreview(props) {
  var baseVc = props.vc;
  var appearanceState = React11.useState("system");
  var appearance = usePreviewAppearance(appearanceState[0]);
  var session = props.session;
  var modelStyles = appearance.hostStyles.model;
  var composerStyles = appearance.hostStyles.composer;
  var vc = useThinkVisual(baseVc, appearance.dark);
  var countState = React11.useState(5);
  var count = countState[0];
  var setShape = function(n) {
    interaction.cancel();
    var next = clampPreviewCount(n);
    countState[1](next);
    indexState[1](next);
  };
  var indexState = React11.useState(function() {
    return count;
  });
  var index = indexState[0];
  var setIndex = indexState[1];
  var draftState = React11.useState("");
  var menuState = React11.useState(true);
  var menuOpen = menuState[0];
  var layerRef = React11.useRef(null);
  var stageRef = React11.useRef(null);
  var seatRef = React11.useRef(null);
  var previewMenuRef = React11.useRef(null);
  var geometryState = React11.useState({ right: 0, overlap: 0 });
  var geometry = geometryState[0];
  var previewSliderRef = React11.useRef(null);
  var onSliderFraction = React11.useCallback(function(fraction) {
    var fill = seatRef.current && seatRef.current.querySelector("." + SEAT_METER_FILL_CLASS);
    setMeterDragFraction(fill, fraction);
  }, []);
  var levels = React11.useMemo(function() {
    return makePreviewLevels(count);
  }, [count]);
  var presentPreview = React11.useCallback(function(draft) {
    var shown = draft === null ? index : draft;
    return { index: shown, display: thoughtDisplay(levels, levels[shown].id) };
  }, [levels, index]);
  var surface = useThinkSurface({
    visual: vc,
    present: presentPreview,
    slider: {
      levels,
      levelKey: count,
      motion: vc.sliderMotion,
      rootRef: previewSliderRef,
      scopeKey: String(menuOpen) + ":" + String(vc.sliderOn),
      disabled: false,
      begin: function() {
        return true;
      },
      isCurrent: function() {
        return true;
      },
      onDraft: function() {
      },
      onCancel: function() {
      },
      onCommit: setIndex,
      onFraction: onSliderFraction
    },
    effects: {
      sliderRef: previewSliderRef,
      sliderActive: vc.sliderOn === true && menuOpen,
      particleActive: true,
      scopeKey: "preview",
      getDark: function() {
        return appearance.dark;
      },
      getRect: function() {
        var stage = stageRef.current;
        if (!stage || typeof stage.getBoundingClientRect !== "function") return null;
        var rect = stage.getBoundingClientRect();
        return rect && rect.width > 0 ? rect : null;
      },
      getHost: function() {
        return layerRef.current;
      }
    }
  });
  var interaction = surface.interaction;
  React11.useEffect(function() {
    var card = stageRef.current, seat = seatRef.current, menu = previewMenuRef.current;
    if (!card || !seat || !card.getBoundingClientRect || !seat.getBoundingClientRect) return void 0;
    function measure() {
      var a = card.getBoundingClientRect(), b = seat.getBoundingClientRect();
      if (!(a.width > 0 && b.width > 0)) return;
      var menuWidth = menu && menu.getBoundingClientRect ? menu.getBoundingClientRect().width : 0;
      var right = Math.max(0, Math.min(a.right - b.right, a.width - menuWidth)), overlap = Math.max(0, b.top - a.top);
      geometryState[1](function(old) {
        return Math.abs(old.right - right) < 0.5 && Math.abs(old.overlap - overlap) < 0.5 ? old : { right, overlap };
      });
    }
    measure();
    if (typeof ResizeObserver === "undefined") return void 0;
    var observer = new ResizeObserver(measure);
    observer.observe(card);
    observer.observe(seat);
    if (menu) observer.observe(menu);
    return function() {
      observer.disconnect();
    };
  }, [menuOpen, modelStyles, composerStyles, session.modelName, vc.sliderOn, vc.menuTextColor]);
  var shownIndex = surface.presentation.index;
  var display = surface.presentation.display;
  var seatModel = surface.seat;
  var modelLabel = session.modelName || t(session.modelLoading ? "\u6A21\u578B\u52A0\u8F7D\u4E2D" : "\u8BF7\u9009\u62E9\u6A21\u578B");
  var placeholder = t(session.planActive ? "\u8BA1\u5212\u8F93\u5165\u6846\u5360\u4F4D" : "\u8F93\u5165\u6846\u5360\u4F4D");
  var badge = session.model && session.model.badge;
  var badgeText = "";
  try {
    if (badge) badgeText = props.ctx.locale.resolveText(badge.text);
  } catch (error) {
  }
  var modelLabelNode = session.model ? React11.createElement(
    "span",
    { "data-provider-id": session.providerId, "data-model-id": session.model.id },
    badge && badgeText && UI2.Tag ? React11.createElement(
      "span",
      { className: modelStyles && modelStyles.badgedName },
      React11.createElement(UI2.Tag, { className: modelStyles && modelStyles.badge, tone: badge.tone }, badgeText),
      " ",
      React11.createElement("span", { className: modelStyles && modelStyles.badgedNameText }, modelLabel)
    ) : modelLabel
  ) : modelLabel;
  var previewVarsCss = React11.useMemo(function() {
    return scopedThemeVarsCss(themeVarDecls(baseVc), PREVIEW_STAGE_SCOPE, PREVIEW_DARK_SCOPE);
  }, [baseVc]);
  return React11.createElement(
    "div",
    { className: "dts-preview", "data-dts-part": "preview", "data-dts-appearance": appearance.dark ? "dark" : "light", style: appearance.tokens },
    React11.createElement("style", {
      "data-dts-part": "preview-vars",
      key: "preview-vars",
      dangerouslySetInnerHTML: { __html: previewVarsCss }
    }),
    React11.createElement(
      "div",
      {
        className: "dts-preview__stage",
        "data-dts-part": "preview-stage",
        // 舞台外观：亮暗两块变量（描边/渐变/fg）全由上面的 previewVarsCss 与
        // styles 的舞台规则按该属性选择，组件不再内联覆写任何变量。
        "data-dts-appearance": appearance.dark ? "dark" : "light"
      },
      React11.createElement(
        "div",
        { className: "dts-preview__menuWrap", "data-plugin": modelStyles ? "@deepseek-ai/dsh-client-ui-model-selection" : void 0 },
        React11.createElement(
          "div",
          { className: "dts-preview__appearance" },
          [{ value: "light", label: "\u6D45\u8272", icon: UI2.IconLightOutlineMedium }, { value: "dark", label: "\u6DF1\u8272", icon: UI2.IconDarkOutlineMedium }, { value: "system", label: "\u8DDF\u968F\u7CFB\u7EDF", icon: UI2.IconFollowsystemOutlineMedium }].map(function(option) {
            return React11.createElement(
              UI2.Button,
              {
                key: option.value,
                type: "button",
                size: "sm",
                variant: "ghost",
                className: "dts-preview__appearanceChoice",
                "aria-pressed": appearanceState[0] === option.value,
                onClick: function() {
                  appearanceState[1](option.value);
                }
              },
              option.icon ? React11.createElement(option.icon) : null,
              t(option.label)
            );
          })
        ),
        vc.sliderOn === true || vc.menuTextColor === true ? React11.createElement(
          UI2.MenuSurface,
          {
            className: modelStyles ? "dts-preview__menu " + modelStyles.menu + " " + modelStyles.settingsMenu : "dts-preview__menu",
            "data-dts-part": "preview-menu",
            "data-dts-host-style": modelStyles ? "1" : void 0,
            style: { marginRight: geometry.right + "px", marginBottom: -geometry.overlap + "px", visibility: menuOpen ? "visible" : "hidden" },
            ref: previewMenuRef,
            "aria-hidden": !menuOpen
          },
          React11.createElement(
            "div",
            {
              className: modelStyles ? modelStyles.cell : "dts-preview__menuLabel",
              "data-dts-part": "preview-effort-row",
              style: vc.sliderOn === true ? {
                height: "auto",
                flexWrap: "wrap",
                paddingTop: ROW_PADDING_BLOCK,
                paddingBottom: ROW_PADDING_BLOCK
              } : void 0
            },
            React11.createElement("span", { className: modelStyles ? modelStyles.cellLabel : void 0 }, t("\u601D\u8003\u6863\u4F4D")),
            React11.createElement("span", {
              className: modelStyles ? modelStyles.cellValue : void 0,
              "data-dts-part": "preview-menu-value",
              style: { color: surface.menuTextColor || void 0 }
            }, levels[shownIndex].name),
            UI2.IconChevronRightOutlineRegular ? React11.createElement(UI2.IconChevronRightOutlineRegular, { className: modelStyles ? modelStyles.cellChevron : void 0, size: 12 }) : null,
            vc.sliderOn === true ? React11.createElement(
              "div",
              { className: "dts-inline" },
              React11.createElement(SliderControl, {
                preview: true,
                rootRef: previewSliderRef,
                interaction,
                levels,
                index: shownIndex,
                display,
                vc,
                ariaLabel: t("\u601D\u8003\u6863\u4F4D"),
                label: levels[shownIndex].name
              })
            ) : null
          )
        ) : null
      ),
      React11.createElement(
        "div",
        { "data-plugin": composerStyles ? "@deepseek-ai/dsh-client-ui-conversation" : void 0 },
        React11.createElement(
          "div",
          {
            className: ["dts-preview__composer", composerStyles && composerStyles.card].filter(Boolean).join(" "),
            "data-dts-part": "preview-composer",
            "data-dts-host-style": composerStyles ? "1" : void 0,
            "data-dts-backdrop": vc.composerBorderOn === true ? "1" : void 0,
            "data-dts-glow": vc.composerGlowOn === true ? "1" : void 0,
            ref: stageRef
          },
          React11.createElement("div", { className: "dts-preview__layers", "data-dts-part": "preview-layers", "aria-hidden": "true", ref: layerRef }),
          React11.createElement(
            "div",
            { className: composerStyles ? composerStyles.scroll : void 0 },
            React11.createElement(
              "div",
              { className: composerStyles ? composerStyles.grow : "dts-preview__grow" },
              React11.createElement("div", { className: composerStyles ? composerStyles.input : "dts-preview__input", contentEditable: "plaintext-only", role: "textbox", "aria-multiline": "true", "aria-label": placeholder, "data-dts-part": "preview-input", onInput: function(event) {
                draftState[1](event.currentTarget.innerText || "");
              } }),
              !draftState[0] ? React11.createElement("div", { className: composerStyles ? composerStyles.placeholder : "dts-preview__placeholder", "aria-hidden": "true" }, placeholder) : null
            )
          ),
          React11.createElement(
            "div",
            { className: composerStyles ? composerStyles.row : "dts-preview__composerRow" },
            React11.createElement(
              "div",
              { className: composerStyles ? composerStyles.tools : "dts-preview__composerTools" },
              React11.createElement(
                "button",
                { type: "button", className: composerStyles ? composerStyles.add : "dts-preview__add", tabIndex: -1, "aria-disabled": true, "aria-label": t("\u6DFB\u52A0\u6587\u4EF6\u6216\u8C03\u7528\u6307\u4EE4") },
                UI2.IconPlusOutlineMedium ? React11.createElement(UI2.IconPlusOutlineMedium, { size: 14 }) : "+"
              ),
              React11.createElement(
                "div",
                { className: composerStyles ? composerStyles.modes : "dts-preview__composerTools" },
                React11.createElement(OfficialSessionControl, { ctx: props.ctx, session, slot: "conversation.input.permission", module: "@deepseek-ai/dsh-client-ui-permission-presets" }),
                React11.createElement(OfficialSessionControl, { ctx: props.ctx, session, slot: "conversation.input.plan", module: "@deepseek-ai/dsh-client-ui-plan" })
              )
            ),
            React11.createElement(
              "div",
              { className: composerStyles ? composerStyles.trailing : "dts-preview__composerTools" },
              React11.createElement(
                "span",
                { "data-plugin": modelStyles ? "@deepseek-ai/dsh-client-ui-model-selection" : void 0 },
                React11.createElement(
                  modelStyles ? "button" : UI2.Button,
                  {
                    className: modelStyles ? "dts-preview__seat " + modelStyles.trigger : "dts-preview__seat",
                    ...modelStyles ? {} : { variant: "ghost", size: "sm" },
                    type: "button",
                    "data-dts-part": "preview-seat",
                    "data-dts-seat-order": vc.seatOrder,
                    ref: seatRef,
                    "aria-expanded": menuOpen,
                    title: modelLabel + " \xB7 " + levels[shownIndex].name,
                    onClick: function() {
                      menuState[1](!menuOpen);
                    },
                    "data-dts-seat": seatModel.border ? "1" : void 0,
                    "data-dts-seat-glow": seatModel.glow ? "1" : void 0
                  },
                  UI2.IconDataOutlineRegular && modelStyles ? React11.createElement(UI2.IconDataOutlineRegular, { className: modelStyles.triggerIcon, size: 16, "data-dts-seat-prefix": "1" }) : null,
                  React11.createElement(
                    "span",
                    { className: modelStyles ? modelStyles.triggerLabel : void 0, "data-dts-seat-part": "model" },
                    modelLabelNode
                  ),
                  seatModel.meter ? React11.createElement("span", {
                    className: SEAT_CLASS,
                    "data-dts-part": "preview-seat-think",
                    "data-dts-seat-part": "meter",
                    "aria-hidden": "true",
                    style: { "--dts-meter-height": seatModel.pct + "%", "--dts-meter-background": display.filled ? seatModel.color : void 0 },
                    dangerouslySetInnerHTML: { __html: SEAT_METER_HTML }
                  }) : null,
                  React11.createElement(
                    "span",
                    {
                      className: ["dts-preview__seatEffort", modelStyles && (modelStyles.triggerEffort || modelStyles.triggerCaption)].filter(Boolean).join(" "),
                      "data-dts-seat-part": "effort",
                      style: seatModel.textColor !== "" ? { color: seatModel.textColor } : void 0
                    },
                    levels[shownIndex].name
                  ),
                  UI2.IconChevronDownOutlineRegular && modelStyles ? React11.createElement(UI2.IconChevronDownOutlineRegular, { className: [modelStyles.chevron, menuOpen && modelStyles.chevronOpen].filter(Boolean).join(" "), size: 12 }) : null
                )
              ),
              React11.createElement(
                "button",
                { type: "button", className: composerStyles ? composerStyles.primary : "dts-preview__send", disabled: !draftState[0].trim(), "aria-label": t("\u53D1\u9001\u6D88\u606F"), "data-dts-part": "preview-send" },
                React11.createElement("svg", { viewBox: "0 0 16 16", width: 16, height: 16, "aria-hidden": true }, React11.createElement("path", { d: "M8.3125 0.980183C8.66767 1.0531 8.97902 1.20418 9.2627 1.43233C9.48724 1.61297 9.73029 1.85793 9.97949 2.10714L14.707 6.83468L13.293 8.24874L9 3.95577V15.0417H7V3.95577L2.70703 8.24874L1.29297 6.83468L6.02051 2.10714C6.26971 1.85793 6.51277 1.61297 6.7373 1.43233C6.97662 1.23986 7.28445 1.04402 7.6875 0.980183C7.8973 0.947006 8.1031 0.95516 8.3125 0.980183Z", fill: "currentColor" }))
              )
            )
          )
        )
      )
    ),
    React11.createElement(
      "div",
      { className: "dts-preview__footer" },
      React11.createElement(RangeRow, {
        k: "preview-count",
        attrs: { "data-dts-part": "preview-count" },
        label: t("\u6863\u4F4D"),
        value: count,
        min: PREVIEW_LEVELS_MIN,
        max: PREVIEW_LEVELS_MAX,
        step: 1,
        format: String,
        aria: t("\u6863\u4F4D"),
        onChange: setShape
      }),
      props.actions
    )
  );
}
function PreviewAdapter(props) {
  var session = usePreviewSession(props.ctx);
  return React11.createElement(SliderPreview, Object.assign({}, props, { session }));
}

// src/client/settings-editor.js
var React12 = __toESM(require("react"), 1);
var UI3 = __toESM(require("@deepseek-ai/dsh-client-ui-primitives"), 1);

// src/client/sticky-top.js
function parsePx(value) {
  if (typeof value !== "string" || !value.endsWith("px")) return null;
  var n = parseFloat(value);
  return Number.isFinite(n) ? n : null;
}
function stickyOffsetFromCandidates(candidates, scrollerRect, cardRect) {
  if (!scrollerRect || !cardRect) return 0;
  var best = 0;
  var cap = scrollerRect.height / 2;
  var list = candidates || [];
  for (var i = 0; i < list.length; i += 1) {
    var c = list[i];
    if (!c || !c.rect || !(c.height > 0) || c.beforeCard !== true) continue;
    var r = c.rect;
    if (r.left >= cardRect.right || r.right <= cardRect.left) continue;
    if (Math.abs(r.top - (scrollerRect.top + (c.topPx || 0))) > 1) continue;
    var bottom = Math.round(r.bottom - scrollerRect.top);
    if (bottom > best && bottom <= cap) best = bottom;
  }
  return best;
}
function findScrollAncestor(node) {
  var el = node ? node.parentElement : null;
  while (el && el !== document.documentElement) {
    var st = null;
    try {
      st = window.getComputedStyle(el);
    } catch (error) {
      return null;
    }
    if (st && /(auto|scroll)/.test(st.overflowY)) return el;
    el = el.parentElement;
  }
  return null;
}
function collectStickyCandidates(scroller, card) {
  var out = [];
  if (!scroller || !card || typeof scroller.querySelectorAll !== "function") return out;
  var nodes = null;
  try {
    nodes = scroller.querySelectorAll("*");
  } catch (error) {
    return out;
  }
  for (var i = 0; i < nodes.length; i += 1) {
    var n = nodes[i];
    if (n === card || typeof card.contains === "function" && card.contains(n)) continue;
    var st = null;
    try {
      st = window.getComputedStyle(n);
    } catch (error) {
      continue;
    }
    if (!st || st.position !== "sticky" && st.position !== "fixed") continue;
    if (st.display === "none" || st.visibility === "hidden") continue;
    var topPx = parsePx(st.top);
    if (topPx === null) continue;
    var r = null;
    try {
      r = n.getBoundingClientRect();
    } catch (error) {
      continue;
    }
    if (!r || !(r.height > 0)) continue;
    var beforeCard = false;
    try {
      beforeCard = !!(n.compareDocumentPosition(card) & 4);
    } catch (error) {
      continue;
    }
    out.push({ node: n, topPx, height: r.height, beforeCard, rect: { left: r.left, right: r.right, top: r.top, bottom: r.bottom } });
  }
  return out;
}
function installStickyTopTracking(card) {
  var noop = function() {
  };
  if (typeof document === "undefined" || typeof window === "undefined") return noop;
  if (!card || typeof card.getBoundingClientRect !== "function") return noop;
  if (!card.style || typeof card.style.setProperty !== "function") return noop;
  var scroller = null;
  try {
    scroller = findScrollAncestor(card);
  } catch (error) {
    return noop;
  }
  if (!scroller) return noop;
  var candidates = [];
  var scheduled = false;
  var refreshScheduled = false;
  var disposed = false;
  var raf = typeof window.requestAnimationFrame === "function" ? window.requestAnimationFrame.bind(window) : null;
  var observer = null;
  var apply2 = function() {
    scheduled = false;
    if (disposed) return;
    try {
      var scRect = scroller.getBoundingClientRect();
      var cardRect = card.getBoundingClientRect();
      var live = [];
      for (var i = 0; i < candidates.length; i += 1) {
        var c = candidates[i];
        var r = c.node.getBoundingClientRect();
        live.push({ topPx: c.topPx, height: r.height, beforeCard: c.beforeCard, rect: { left: r.left, right: r.right, top: r.top, bottom: r.bottom } });
      }
      card.style.setProperty("--dts-sticky-top", stickyOffsetFromCandidates(live, scRect, cardRect) + "px");
    } catch (error) {
    }
  };
  var schedule = function() {
    if (scheduled || disposed) return;
    scheduled = true;
    if (raf) raf(apply2);
    else apply2();
  };
  var refresh = function() {
    if (disposed) return;
    candidates = collectStickyCandidates(scroller, card);
    schedule();
  };
  var scheduleRefresh = function() {
    if (refreshScheduled || disposed) return;
    refreshScheduled = true;
    if (raf) raf(function() {
      refreshScheduled = false;
      refresh();
    });
    else {
      refreshScheduled = false;
      refresh();
    }
  };
  var onScroll = function() {
    schedule();
  };
  try {
    window.addEventListener("resize", refresh);
    scroller.addEventListener("scroll", onScroll, { passive: true });
  } catch (error) {
    return noop;
  }
  if (typeof MutationObserver === "function") {
    try {
      observer = new MutationObserver(function() {
        scheduleRefresh();
      });
      observer.observe(scroller, { childList: true });
    } catch (error) {
      observer = null;
    }
  }
  refresh();
  return function() {
    disposed = true;
    if (observer) {
      try {
        observer.disconnect();
      } catch (error) {
      }
      observer = null;
    }
    try {
      window.removeEventListener("resize", refresh);
    } catch (error) {
    }
    try {
      scroller.removeEventListener("scroll", onScroll);
    } catch (error) {
    }
    candidates = [];
  };
}

// src/client/settings-editor.js
function useModelOrderStyles() {
  var state = React12.useState(null);
  React12.useEffect(function() {
    if (typeof document === "undefined") return void 0;
    var update = function() {
      state[1](modelOrderClasses(document));
    };
    update();
    return observeHostStyles(document, update);
  }, []);
  return state[0];
}
function SeatOrderControl(props) {
  var drag = React12.useRef(null);
  var listRef = React12.useRef(null);
  var orderRef = React12.useRef(props.value.split("-"));
  var changeRef = React12.useRef(props.onChange);
  var meterRef = React12.useRef(props.meterVisible);
  var styles = useModelOrderStyles();
  orderRef.current = props.value.split("-");
  changeRef.current = props.onChange;
  meterRef.current = props.meterVisible;
  var dragState = React12.useState("");
  var labels = { model: t("\u6A21\u578B\u540D\u79F0"), effort: t("\u6863\u4F4D\u6587\u5B57"), meter: t("{level}\u6307\u793A\u6761", { level: t("\u6863\u4F4D") }) };
  function visibleOrder() {
    return orderRef.current.filter(function(part) {
      return part !== "meter" || meterRef.current;
    });
  }
  function move(part, index) {
    var full = orderRef.current.slice();
    var visible = visibleOrder();
    var from = visible.indexOf(part);
    index = clampNumber(index, 0, visible.length - 1);
    if (from < 0 || from === index) return;
    visible.splice(from, 1);
    visible.splice(index, 0, part);
    var next = full.map(function(item) {
      return item === "meter" && !meterRef.current ? item : visible.shift();
    });
    orderRef.current = next;
    changeRef.current(next.join("-"));
  }
  function clearDrag(cancel) {
    var active = drag.current;
    if (!active) return;
    drag.current = null;
    window.removeEventListener("pointermove", active.move);
    window.removeEventListener("pointerup", active.up);
    window.removeEventListener("pointercancel", active.cancel);
    window.removeEventListener("blur", active.cancel);
    if (cancel) changeRef.current(active.original);
    dragState[1]("");
  }
  React12.useEffect(function() {
    return function() {
      var active = drag.current;
      if (!active) return;
      window.removeEventListener("pointermove", active.move);
      window.removeEventListener("pointerup", active.up);
      window.removeEventListener("pointercancel", active.cancel);
      window.removeEventListener("blur", active.cancel);
      drag.current = null;
    };
  }, []);
  return React12.createElement(
    "div",
    {
      className: "dts-card__order",
      role: "group",
      "aria-label": t("\u663E\u793A\u987A\u5E8F"),
      ref: listRef,
      "data-plugin": styles ? "@deepseek-ai/dsh-client-ui-settings-models" : void 0
    },
    visibleOrder().map(function(part) {
      return React12.createElement(
        "button",
        {
          key: part,
          type: "button",
          className: ["dts-card__orderItem", styles && styles.modelEntry].filter(Boolean).join(" "),
          "data-dts-order-item": part,
          "data-dragging": dragState[0] === part ? "true" : void 0,
          onPointerDown: function(event) {
            if (drag.current || typeof event.button === "number" && event.button !== 0) return;
            event.preventDefault();
            event.currentTarget.focus();
            var active = { id: event.pointerId, original: orderRef.current.join("-") };
            active.move = function(e) {
              if (!drag.current || e.pointerId !== active.id || !listRef.current) return;
              var children = listRef.current.querySelectorAll("[data-dts-order-item]");
              var best = -1, distance = Infinity;
              for (var i = 0; i < children.length; i += 1) {
                var rect = children[i].getBoundingClientRect();
                var dx = e.clientX - (rect.left + rect.width / 2), dy = e.clientY - (rect.top + rect.height / 2);
                var next = dx * dx + dy * dy;
                if (next < distance) {
                  distance = next;
                  best = i;
                }
              }
              if (best >= 0) move(part, best);
            };
            active.up = function(e) {
              if (e.pointerId === active.id) clearDrag(false);
            };
            active.cancel = function(e) {
              if (e.type === "blur" || e.pointerId === active.id) clearDrag(true);
            };
            drag.current = active;
            dragState[1](part);
            window.addEventListener("pointermove", active.move);
            window.addEventListener("pointerup", active.up);
            window.addEventListener("pointercancel", active.cancel);
            window.addEventListener("blur", active.cancel);
          },
          onKeyDown: function(event) {
            var visible = visibleOrder(), current = visible.indexOf(part);
            var next = event.key === "ArrowLeft" || event.key === "ArrowUp" ? current - 1 : event.key === "ArrowRight" || event.key === "ArrowDown" ? current + 1 : event.key === "Home" ? 0 : event.key === "End" ? visible.length - 1 : current;
            if (next !== current) {
              event.preventDefault();
              move(part, next);
            }
          }
        },
        React12.createElement(
          "span",
          { className: ["dts-card__orderGrip", styles && styles.modelGrip].filter(Boolean).join(" "), "aria-hidden": "true" },
          UI3.IconDragDotsFillRegular ? React12.createElement(UI3.IconDragDotsFillRegular, { size: 14 }) : "\u22EE\u22EE"
        ),
        React12.createElement(
          "span",
          { className: ["dts-card__orderRow", styles && styles.modelRow].filter(Boolean).join(" ") },
          React12.createElement(
            "span",
            { className: ["dts-card__orderSummary", styles && styles.modelSummary].filter(Boolean).join(" ") },
            React12.createElement("span", { className: styles && styles.modelSummaryId }, labels[part])
          )
        )
      );
    })
  );
}
function reconcileDraft(current, saved) {
  if (!current) return null;
  var changes = current.changes;
  var preset = current.preset === true;
  if (preset) {
    var themeMatches = Object.keys(changes.theme).every(function(section) {
      return Object.keys(changes.theme[section]).every(function(field) {
        return changes.theme[section][field] === saved.theme[section][field];
      });
    });
    preset = !themeMatches || changes.activeThemeId !== saved.activeThemeId || changes.menuTextColor !== saved.menuTextColor;
  }
  var next = {};
  Object.keys(changes).forEach(function(key) {
    if (key !== "theme") {
      if (preset && (key === "activeThemeId" || key === "menuTextColor") || changes[key] !== saved[key]) next[key] = changes[key];
      return;
    }
    var theme = {};
    Object.keys(changes.theme).forEach(function(section) {
      var fields = {};
      Object.keys(changes.theme[section]).forEach(function(field) {
        if (preset || changes.theme[section][field] !== saved.theme[section][field]) fields[field] = changes.theme[section][field];
      });
      if (Object.keys(fields).length) theme[section] = fields;
    });
    if (Object.keys(theme).length) next.theme = theme;
  });
  if (!Object.keys(next).length) return null;
  return { changes: next, preset };
}
function updateDraftPatch(current, patch, saved, force) {
  current = reconcileDraft(current, saved);
  var next = Object.assign({}, current && current.changes);
  var preset = force === true || !!(current && current.preset);
  Object.keys(patch).forEach(function(key) {
    if (key !== "theme") {
      if (!preset && patch[key] === saved[key]) delete next[key];
      else next[key] = patch[key];
      return;
    }
    var theme = Object.assign({}, next.theme);
    Object.keys(patch.theme).forEach(function(section) {
      var fields = Object.assign({}, theme[section]);
      Object.keys(patch.theme[section]).forEach(function(field) {
        if (!preset && patch.theme[section][field] === saved.theme[section][field]) delete fields[field];
        else fields[field] = patch.theme[section][field];
      });
      if (Object.keys(fields).length) theme[section] = fields;
      else delete theme[section];
    });
    if (Object.keys(theme).length) next.theme = theme;
    else delete next.theme;
  });
  return reconcileDraft({ changes: next, preset }, saved);
}
function SettingsEditor(props) {
  useSource(props && props.__ctx && props.__ctx.locale, null);
  var cardRef = React12.useRef(null);
  React12.useEffect(function() {
    var node = cardRef.current;
    if (!node) return void 0;
    return installStickyTopTracking(node);
  }, []);
  var saved = props.settings;
  var draftState = React12.useState(null);
  var pending = draftState[0];
  var setDraft = draftState[1];
  var reconciled = React12.useMemo(function() {
    return reconcileDraft(pending, saved);
  }, [pending, saved]);
  var changes = reconciled && reconciled.changes;
  React12.useEffect(function() {
    setDraft(function(current) {
      return reconcileDraft(current, saved);
    });
  }, [saved]);
  var errorState = React12.useState(false);
  var saveError = errorState[0];
  var setSaveError = errorState[1];
  React12.useEffect(function() {
    if (saveError === "save" && pending && !reconciled) setSaveError(false);
  }, [saveError, pending, reconciled]);
  var draft = React12.useMemo(function() {
    if (!changes) return saved;
    var merged = Object.assign({}, saved, changes);
    if (changes.theme) merged.theme = mergeThemePatch(saved.theme, changes.theme);
    return merged;
  }, [saved, changes]);
  var savedJson = React12.useMemo(function() {
    return JSON.stringify(saved);
  }, [saved]);
  var draftJson = React12.useMemo(function() {
    return !changes ? null : JSON.stringify(draft);
  }, [draft]);
  var dirty = draftJson !== null && draftJson !== savedJson;
  var patch = function(p, force) {
    var latest = typeof props.getSettings === "function" ? props.getSettings() : saved;
    setDraft(function(current) {
      return updateDraftPatch(current, p, latest, force);
    });
  };
  var patchTheme = function(p) {
    patch({ theme: p });
  };
  var vc = effectiveVisual(draft);
  var th = draft.theme;
  var speedText = function(v) {
    return v.toFixed(2).replace(/(\.\d)0$/, "$1") + "\xD7";
  };
  var followOptions = [{ value: "follow", label: t("\u8DDF\u968F\u6863\u4F4D") }, { value: "solid", label: t("\u56FA\u5B9A") }];
  var colorOptions = [{ value: "level", label: t("\u9010\u6863\u53D8\u8272") }, { value: "solid", label: t("\u56FA\u5B9A") }, { value: "gradient", label: t("\u6E10\u53D8") }];
  var schemaLabel = function(key) {
    for (var s = 0; s < SETTINGS_SCHEMA.length; s += 1) if (SETTINGS_SCHEMA[s].key === key) return SETTINGS_SCHEMA[s].label;
    return key;
  };
  var switchRow = function(key) {
    return React12.createElement(SwitchRow, {
      k: key,
      label: t(schemaLabel(key), key === "seatThink" ? { level: t("\u6863\u4F4D") } : void 0),
      checked: vc[key] === true,
      onChange: function(checked) {
        var p = {};
        p[key] = checked;
        patch(p);
      }
    });
  };
  var patchField = function(section, field, value) {
    var p = {};
    p[section] = {};
    p[section][field] = value;
    patchTheme(p);
  };
  var themeValue = function(section, field) {
    return { value: th[section][field], onChange: function(next) {
      patchField(section, field, next);
    } };
  };
  var themeSwitchRow = function(section, field, label) {
    return React12.createElement(SwitchRow, {
      k: "theme." + section + "." + field,
      label: t(label),
      checked: th[section][field] === true,
      onChange: function(checked) {
        patchField(section, field, checked);
      }
    });
  };
  var themeColor = function(section, item) {
    return Object.assign({ k: item.key }, themeValue(section, item.field));
  };
  var themeRangeRow = function(section, field, spec) {
    return React12.createElement(RangeRow, Object.assign({
      k: spec.k,
      label: t(spec.label),
      min: spec.min,
      max: spec.max,
      step: spec.step,
      format: spec.format,
      aria: spec.aria
    }, themeValue(section, field)));
  };
  var segmentRow = function(k, spec) {
    return React12.createElement(SegmentRow, { k, label: t(spec.label), aria: spec.aria, value: spec.value, options: spec.options, onChange: spec.onChange });
  };
  var colorSide = function(section, fields) {
    return { k: fields[0].key, items: fields.map(function(item) {
      return themeColor(section, item);
    }) };
  };
  var colorGrid = function(section, spec) {
    var solid = spec.mode === "solid";
    return React12.createElement(ColorGrid, {
      k: spec.k,
      aria: spec.aria,
      light: colorSide(section, solid ? [spec.light[0]] : spec.light),
      dark: colorSide(section, solid ? [spec.dark[0]] : spec.dark)
    });
  };
  var presetRows = React12.createElement(
    "div",
    { className: "dts-themeBtns", key: "presets" },
    [PRESET_ZCODE_ID, PRESET_HS_ID].map(function(id) {
      var active = draft.activeThemeId === id;
      return React12.createElement(
        UI3.Button,
        {
          type: "button",
          variant: active ? "primary" : "outline",
          size: "sm",
          key: id,
          "data-dts-preset": id,
          "aria-pressed": active,
          onClick: function() {
            patch({ activeThemeId: id, theme: presetTheme(id), menuTextColor: true }, true);
          }
        },
        t(id === PRESET_ZCODE_ID ? "\u9ED8\u8BA4" : "\u9AD8\u901F")
      );
    })
  );
  var sliderGroupRows = [switchRow("sliderOn")];
  var menuTextHeads = [switchRow("menuTextColor")];
  var menuTextRows = [];
  if (vc.menuTextColor === true) {
    menuTextHeads.push(segmentRow("menu-text-mode", {
      label: "\u914D\u8272",
      aria: ariaOf("\u601D\u8003\u6863\u4F4D", "\u6863\u4F4D\u6587\u5B57", "\u914D\u8272"),
      value: th.menuText.mode,
      options: followOptions,
      onChange: function(value) {
        patchTheme({ menuText: { mode: value } });
      }
    }));
    if (th.menuText.mode === "solid") {
      menuTextRows.push(React12.createElement(ColorRow, Object.assign({ k: "menu-text-color", label: t("\u989C\u8272"), aria: ariaOf("\u601D\u8003\u6863\u4F4D", "\u6863\u4F4D\u6587\u5B57", "\u989C\u8272") }, themeValue("menuText", "color"))));
    }
  }
  menuTextRows.unshift(React12.createElement(InlineGrid, { k: "menu-text-controls" }, menuTextHeads));
  if (vc.sliderOn !== false) {
    sliderGroupRows.push(segmentRow("slider-motion", {
      label: "\u62D6\u52A8\u65B9\u5F0F",
      aria: ariaOf("\u6863\u4F4D\u6ED1\u6746", "\u62D6\u52A8\u65B9\u5F0F"),
      value: draft.sliderMotion,
      options: [{ value: "snap", label: t("\u9010\u6863\u5438\u9644") }, { value: "follow", label: t("\u8DDF\u968F\u6307\u9488") }],
      onChange: function(value) {
        patch({ sliderMotion: value });
      }
    }));
    var stopsRows = [switchRow("sliderStops")];
    if (vc.sliderStops !== false) stopsRows.push(switchRow("sliderStopsHoverGrow"));
    sliderGroupRows.push(React12.createElement(Group, { k: "stops-group" }, React12.createElement(InlineGrid, { k: "stops-controls" }, stopsRows)));
    var bubbleHeads = [switchRow("sliderBubbles")];
    var bubbleRows = [];
    if (vc.sliderBubbles !== false) {
      bubbleHeads.push(segmentRow("bubble-rhythm", {
        label: "\u6D41\u52A8\u65B9\u5F0F",
        aria: ariaOf("\u6863\u4F4D\u52A8\u6548", "\u6D41\u52A8\u65B9\u5F0F"),
        value: th.bubbles.rhythm,
        options: [{ value: "default", label: t("\u5E73\u7F13") }, { value: "highspeed", label: t("\u6D3B\u8DC3") }],
        onChange: function(value) {
          patchTheme({ bubbles: { rhythm: value } });
        }
      }));
      bubbleRows.push(React12.createElement(Grid, { k: "bubble-parameters" }, [
        themeRangeRow("bubbles", "count", {
          label: "\u6570\u91CF",
          min: BUBBLE_COUNT_MIN,
          max: BUBBLE_COUNT_MAX,
          step: 1,
          format: String,
          k: "bubble-count",
          aria: ariaOf("\u6863\u4F4D\u52A8\u6548", "\u6570\u91CF")
        }),
        themeRangeRow("bubbles", "speed", {
          label: "\u901F\u5EA6",
          min: BUBBLE_SPEED_MIN,
          max: BUBBLE_SPEED_MAX,
          step: BUBBLE_SPEED_STEP,
          format: speedText,
          k: "bubble-speed",
          aria: ariaOf("\u6863\u4F4D\u52A8\u6548", "\u901F\u5EA6")
        }),
        themeRangeRow("bubbles", "threshold", {
          label: "\u9608\u503C",
          min: 0,
          max: 100,
          step: 5,
          format: function(v) {
            return String(v) + "%";
          },
          k: "bubble-threshold",
          aria: ariaOf("\u6863\u4F4D\u52A8\u6548", "\u9608\u503C")
        })
      ]));
      bubbleRows.push(React12.createElement(InlineGrid, { k: "bubble-flow" }, [
        themeSwitchRow("bubbles", "countFade", "\u4F4E\u6863\u51CF\u5C11\u6C14\u6CE1"),
        themeSwitchRow("bubbles", "speedFade", "\u4F4E\u6863\u964D\u4F4E\u901F\u5EA6")
      ]));
    }
    bubbleRows.unshift(React12.createElement(InlineGrid, { k: "bubble-controls" }, bubbleHeads));
    sliderGroupRows.push(React12.createElement(Group, { k: "bubbles-group" }, bubbleRows));
  }
  var sliderRows = [React12.createElement(Group, { k: "slider-group" }, sliderGroupRows), React12.createElement(Group, { k: "menu-text-group" }, menuTextRows)];
  var colorRows = [
    segmentRow("effort-mode", {
      label: "\u914D\u8272",
      aria: ariaOf("\u989C\u8272"),
      value: th.effort.mode,
      options: colorOptions,
      onChange: function(value) {
        patchTheme({ effort: { mode: value } });
      }
    }),
    colorGrid("effort", {
      k: "effort-colors",
      aria: ariaOf("\u989C\u8272"),
      mode: th.effort.mode,
      light: [{ field: "from", key: "effort" }, { field: "to", key: "effort-to" }],
      dark: [{ field: "fromDark", key: "effort-dark" }, { field: "toDark", key: "effort-to-dark" }]
    })
  ];
  colorRows.push(React12.createElement(
    InlineGrid,
    { k: "gradient-settings" },
    segmentRow("space", {
      label: "\u6E10\u53D8\u8272\u5F69\u7A7A\u95F4",
      aria: ariaOf("\u6E10\u53D8\u8272\u5F69\u7A7A\u95F4"),
      value: th.effort.space,
      options: [{ value: "oklab", label: "OKLab" }, { value: "oklch", label: "OKLCH" }, { value: "srgb", label: "sRGB" }],
      onChange: function(value) {
        patchTheme({ effort: { space: value } });
      }
    })
  ));
  var customGradientRows = [React12.createElement(SwitchRow, {
    k: "theme.maxGradient.follow",
    label: t("\u52A8\u6548\u914D\u8272"),
    checked: th.maxGradient.follow === false,
    onChange: function(checked) {
      patchTheme({ maxGradient: { follow: !checked } });
    }
  })];
  if (th.maxGradient.follow === false) {
    customGradientRows.push(segmentRow("max-mode", {
      label: "\u914D\u8272",
      aria: ariaOf("\u52A8\u6548\u914D\u8272", "\u914D\u8272"),
      value: th.maxGradient.mode,
      options: colorOptions,
      onChange: function(value) {
        patchTheme({ maxGradient: { mode: value } });
      }
    }));
    customGradientRows.push(colorGrid("maxGradient", {
      k: "max-colors",
      aria: ariaOf("\u52A8\u6548\u914D\u8272"),
      mode: th.maxGradient.mode,
      light: [{ field: "from", key: "max" }, { field: "to", key: "max-to" }],
      dark: [{ field: "fromDark", key: "max-dark" }, { field: "toDark", key: "max-to-dark" }]
    }));
  }
  colorRows.push(React12.createElement(Group, { k: "custom-gradient-group" }, customGradientRows));
  var seatRows = [React12.createElement(
    Group,
    { k: "seat-order-group" },
    React12.createElement(
      "div",
      { className: "dts-card__orderLayout", key: "layout" },
      React12.createElement("div", { className: "dts-card__opt dts-card__orderTitle" }, t("\u663E\u793A\u987A\u5E8F")),
      React12.createElement(SeatOrderControl, {
        value: draft.seatOrder,
        meterVisible: vc.seatThink === true,
        onChange: function(value) {
          patch({ seatOrder: value });
        }
      })
    )
  )];
  var meterHeads = [switchRow("seatThink")];
  var meterRows = [];
  if (vc.seatThink !== false) {
    meterHeads.push(segmentRow("meter-mode", {
      label: "\u914D\u8272",
      aria: ariaOf(t("{level}\u6307\u793A\u6761", { level: t("\u6863\u4F4D") }), "\u914D\u8272"),
      value: th.meter.mode,
      options: [{ value: "follow", label: t("\u8DDF\u968F\u6863\u4F4D") }, { value: "solid", label: t("\u56FA\u5B9A") }, { value: "custom", label: t("\u6E10\u53D8") }],
      onChange: function(value) {
        patchTheme({ meter: { mode: value } });
      }
    }));
    if (th.meter.mode === "solid") {
      meterRows.push(React12.createElement(ColorRow, Object.assign({ k: "meter-color", label: t("\u989C\u8272") }, themeValue("meter", "from"))));
    } else if (th.meter.mode === "custom") {
      meterRows.push(React12.createElement(ColorPairRow, {
        k: "meter-colors",
        label: t("\u8272\u5BF9"),
        values: [themeColor("meter", { field: "from", key: "meter-from" }), themeColor("meter", { field: "to", key: "meter-to" })]
      }));
    }
  }
  meterRows.unshift(React12.createElement(InlineGrid, { k: "meter-controls" }, meterHeads));
  seatRows.push(React12.createElement(Group, { k: "meter-group" }, meterRows));
  var textHeads = [switchRow("seatTextColor")];
  var textRows = [];
  if (vc.seatTextColor !== false) {
    textHeads.push(segmentRow("text-mode", {
      label: "\u914D\u8272",
      aria: ariaOf("\u6863\u4F4D\u6587\u5B57", "\u914D\u8272"),
      value: th.text.mode,
      options: followOptions,
      onChange: function(value) {
        patchTheme({ text: { mode: value } });
      }
    }));
    if (th.text.mode === "solid") {
      textRows.push(React12.createElement(ColorRow, Object.assign({ k: "text-color", label: t("\u989C\u8272"), aria: ariaOf("\u6863\u4F4D\u6587\u5B57", "\u989C\u8272") }, themeValue("text", "color"))));
    }
  }
  textRows.unshift(React12.createElement(InlineGrid, { k: "text-controls" }, textHeads));
  seatRows.push(React12.createElement(Group, { k: "text-group" }, textRows));
  var ambienceGroup = function(section, field, label, prefix) {
    var rows = [themeSwitchRow(section, field + "On", label)];
    if (th[section][field + "On"] === true) {
      rows.push(React12.createElement(ColorGrid, {
        k: section + "-" + field + "-colors",
        aria: ariaOf(prefix, label),
        light: colorSide(section, [{ field: field + "Light", key: section + "-" + field + "-light" }]),
        dark: colorSide(section, [{ field: field + "Dark", key: section + "-" + field + "-dark" }])
      }));
    }
    return React12.createElement(Group, { k: section + "-" + field + "-group" }, rows);
  };
  seatRows.push(ambienceGroup("seat", "border", "\u63CF\u8FB9", "\u6A21\u578B\u9009\u62E9\u5668"));
  seatRows.push(ambienceGroup("seat", "glow", "\u8F89\u5149", "\u6A21\u578B\u9009\u62E9\u5668"));
  var composerRows = [ambienceGroup("composer", "border", "\u63CF\u8FB9", "\u8F93\u5165\u6846"), ambienceGroup("composer", "glow", "\u8F89\u5149", "\u8F93\u5165\u6846")];
  var particleRows = [themeSwitchRow("composer", "particlesOn", "\u60AC\u6D6E\u7C92\u5B50")];
  if (th.composer.particlesOn !== false) {
    particleRows.push(React12.createElement(ColorGrid, {
      k: "particle-colors",
      aria: ariaOf("\u8F93\u5165\u6846", "\u60AC\u6D6E\u7C92\u5B50"),
      light: colorSide("composer", [{ field: "particlesLight", key: "particle-light" }]),
      dark: colorSide("composer", [{ field: "particlesDark", key: "particle-dark" }])
    }));
    particleRows.push(React12.createElement(
      Grid,
      { k: "particle-fps-row" },
      themeRangeRow("composer", "particlesFps", {
        label: "\u5E27\u7387",
        min: PARTICLE_FPS_MIN,
        max: PARTICLE_FPS_MAX,
        step: 1,
        format: function(v) {
          return String(v) + " fps";
        },
        k: "particle-fps",
        aria: ariaOf("\u8F93\u5165\u6846", "\u60AC\u6D6E\u7C92\u5B50", "\u5E27\u7387")
      })
    ));
  }
  composerRows.push(React12.createElement(Group, { k: "particle-group" }, particleRows));
  var presetSection = React12.createElement(Section, { k: "sec-preset", title: t("\u6837\u5F0F\u9884\u8BBE") }, presetRows);
  var sliderSection = React12.createElement(Section, { k: "sec-slider", title: t("\u601D\u8003\u6863\u4F4D") }, sliderRows);
  var colorSection = React12.createElement(Section, { k: "sec-color", title: t("\u989C\u8272") }, colorRows);
  var seatSection = React12.createElement(Section, { k: "sec-seat", title: t("\u6A21\u578B\u9009\u62E9\u5668") }, seatRows);
  var composerSection = React12.createElement(Section, { k: "sec-composer", title: t("\u8F93\u5165\u6846") }, composerRows);
  var actions = React12.createElement(
    "div",
    { className: "dts-card__actions" },
    saveError ? React12.createElement("span", { className: "dts-card__error", role: "alert" }, t("\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5")) : null,
    React12.createElement(UI3.Button, {
      type: "button",
      variant: "outline",
      size: "sm",
      // 恢复默认 = 立即重置已保存配置（写存储，界面即刻回出厂观感）；
      // 放弃 = 只丢草稿回到已保存值——两者语义不同，没保存过时结果才恰好一样。
      onClick: function() {
        try {
          props.onReset();
          setDraft(null);
          setSaveError(false);
        } catch (error) {
          setSaveError("reset");
        }
      }
    }, t("\u6062\u590D\u9ED8\u8BA4")),
    dirty ? React12.createElement(UI3.Button, {
      type: "button",
      variant: "ghost",
      size: "sm",
      className: "dts-card__discard",
      onClick: function() {
        setDraft(null);
        setSaveError(false);
      }
    }, t("\u653E\u5F03")) : null,
    React12.createElement(UI3.Button, {
      type: "button",
      variant: "primary",
      size: "sm",
      className: "dts-card__save",
      disabled: dirty === false,
      onClick: function() {
        try {
          props.onSave(draft, changes);
          setDraft(null);
          setSaveError(false);
        } catch (error) {
          setSaveError("save");
        }
      }
    }, t(dirty === true ? "\u4FDD\u5B58" : "\u5DF2\u4FDD\u5B58"))
  );
  return React12.createElement(
    "div",
    { className: "dts-card", "data-dts-part": "settings-card", ref: cardRef },
    props.preview ? React12.createElement(props.preview, { vc, actions, ctx: props && props.__ctx }) : actions,
    presetSection,
    colorSection,
    sliderSection,
    seatSection,
    composerSection
  );
}

// src/client/settings-card.js
function PluginSettingsCard(props) {
  return React13.createElement(SettingsEditor, {
    __ctx: props && props.__ctx,
    settings: useSettings(),
    getSettings: readSettings,
    onSave: function(_draft, changes) {
      return writeSettings(changes);
    },
    onReset: resetSettings,
    preview: PreviewAdapter
  });
}

// src/client/wiring.js
var SESSION_SERVICE = typeof Cordis.normalizeServiceName === "function" ? "remote:session" : "remote.session";
var inject = ["slots", "sessions", "modelDirectories", "remote", SESSION_SERVICE, "locale"];
function apply(ctx) {
  setLocaleService(ctx.locale || null);
  setBoundTranslation(null);
  try {
    if (ctx.locale && typeof ctx.locale.register === "function") {
      if (typeof ctx.effect === "function") ctx.effect(function() {
        return ctx.locale.register(LOCALE_NS, DICTS);
      }, "think-slider.locale");
      else ctx.locale.register(LOCALE_NS, DICTS);
    }
    if (ctx.locale && typeof ctx.locale.bind === "function") setBoundTranslation(ctx.locale.bind(LOCALE_NS));
  } catch (error) {
    try {
      console.error("[" + PACKAGE_ID + "] \u8BCD\u5178\u6CE8\u518C\u5931\u8D25\uFF0C\u754C\u9762\u6587\u6848\u56DE\u843D\u5185\u7F6E\u8BCD\u5178\uFF1A", error);
    } catch (e) {
    }
    setBoundTranslation(null);
  }
  if (typeof ctx.effect === "function") ctx.effect(installPluginStyles, "think-slider.styles");
  else installPluginStyles();
  try {
    ctx.slots.inject("plugins.bundle.config", function() {
      return ctx.slots.register(
        { name: "plugins.bundle.config", key: PACKAGE_ID, locale: LOCALE_NS },
        function SettingsCard(slotProps) {
          return React14.createElement(PluginSettingsCard, Object.assign({}, slotProps, { __ctx: ctx }));
        }
      );
    });
  } catch (error) {
    try {
      console.error("[" + PACKAGE_ID + "] \u8BE6\u60C5\u9875\u8BBE\u7F6E\u5361\u7247\u6CE8\u518C\u5931\u8D25\uFF1A", error);
    } catch (e) {
    }
  }
  try {
    ctx.slots.inject(SLOT_NAME, function() {
      return ctx.slots.register(
        {
          name: SLOT_NAME,
          id: ENTRY_ID,
          order: ENTRY_ORDER,
          label: function() {
            return "Think";
          },
          // 会话 id 的第二条来路（标准 props 一般已经带了；两条都走 props.sessionId）。
          inject: function(passedSessionId) {
            return { sessionId: passedSessionId };
          }
        },
        function SlotComponent(slotProps) {
          return React14.createElement(HighSpeedPanel, Object.assign({}, slotProps, { __ctx: ctx }));
        }
      );
    });
  } catch (error) {
    try {
      console.error("[" + PACKAGE_ID + "] \u63D2\u69FD\u6CE8\u518C\u5931\u8D25\uFF0C\u63A7\u4EF6\u4E0D\u4F1A\u51FA\u73B0\uFF1A", error);
    } catch (e) {
    }
  }
}
function installPluginStyles() {
  var css = installStyles();
  var vars = applyThemeVars(visualDefaults());
  return function() {
    if (css && css.parentNode) css.parentNode.removeChild(css);
    if (vars && vars.parentNode) vars.parentNode.removeChild(vars);
  };
}
var internals = {
  translate: t,
  HighSpeedPanel,
  PluginSettingsCard,
  SettingsEditor,
  createDirectoryAccess,
  createCommitController,
  effectiveEffortId,
  effortPresentation,
  levelsOf,
  makePreviewLevels,
  officialPreviewTokens,
  meterBackgroundFor,
  playFloatingParticles,
  readSettings,
  resetSettings,
  visualDefaults,
  writeSettings,
  stickyOffsetFromCandidates
};

// src/client/entry.js
var __internals = internals;
    return module.exports;
  },
});
