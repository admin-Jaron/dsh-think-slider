import * as React from "react";
import { useSettings } from "./settings-store.js";
import { resetSettings, writeSettings } from "./settings.js";
import { PreviewAdapter } from "./preview.js";
import { SettingsEditor } from "./settings-editor.js";

function PluginSettingsCard(props) {
  return React.createElement(SettingsEditor, { __ctx: props && props.__ctx, settings: useSettings(),
    onSave: function (_draft, changes) { return writeSettings(changes); }, onReset: resetSettings, preview: PreviewAdapter });
}
export { PluginSettingsCard };
