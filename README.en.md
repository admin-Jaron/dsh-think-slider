# dsh-think-slider

English | [中文](README.md)

A reasoning-effort UI plugin for DeepSeek Harness (DSH). It adds a level slider to the model menu and configurable styling to the model selector and composer. Adjust settings and preview them on the plugin's detail page.

## Features

- **Level slider:** A slider appears in the model menu's reasoning-effort row. Drag to preview a level and release to submit; keyboard controls are also supported. Level dots, hover enlargement, and the level effect can be configured independently. The bubble effect supports Calm or Lively flow, with adjustable count, speed multiplier (0.2–4×), and start position.
- **Menu level text:** Enable independent coloring that follows the level or uses a fixed color. It also works when the slider is off.
- **Model selector:** An energy meter appears beside the effort label. The label can follow the level color or use a fixed color. The meter and label coloring can be disabled independently.
- **Composer:** Configure the border, glow, and floating particles independently. Border and glow share colors for light and dark modes; the model selector and composer have separate settings.
- **Style presets:** Default (green to blue) and High speed (blue to purple) set colors, decoration parameters, and bubble flow style. Flow style, the color range, gradients, and effect parameters remain independently adjustable. Use the color picker or enter HEX: six digits with or without `#` are accepted; three-digit shorthand expands when the field loses focus.
- **Preview:** Edits enter a draft and appear in the preview immediately. Light, dark, and system appearance choices affect the preview only. Select **Save** to apply the draft to sessions, **Discard** to abandon it, or **Reset to defaults** to reset and save all settings immediately. The preview simulates 1–6 thinking levels; actual model levels come from DSH and are not limited by the preview.

When no effort is selected, the display follows the model directory’s declared default. If none is declared, it uses the Off appearance. The plugin does not write a level automatically. If the host does not confirm a submitted level within 10 seconds, the plugin restores the display and reports a timeout; an already issued host request is not necessarily canceled.

## Settings and reduced motion

Settings are stored in DSH localStorage under `dsh-think-slider.settings`, with migration of legacy settings. The plugin does not actively remove this key when disabled or uninstalled. To clear them, delete the key in DevTools → Application → Local Storage.

With `prefers-reduced-motion: reduce`, bubbles are hidden, floating particles do not start, and the relevant slider, meter, border, and glow transitions are disabled.

## Install and use

The plugin is published on npm as `dsh-think-slider`. npm installs the published version; changes in this repository become available through npm after publication.

```sh
# Replace web with the desired profile name
dsh plugin --profile web add dsh-think-slider
```

In DSH Desktop, you can also choose **Plugins → Add plugin → Install third-party plugin** and enter the package name. For local development, choose this directory. Enable the plugin, open a session and the model menu, and use the slider in the reasoning-effort row. Adjust styles on the plugin detail page.

The slider requires at least two valid levels from the current model, an enabled plugin, and a recognizable reasoning-effort row in the host menu. The slider is hidden for a single valid level; model selector styling is controlled independently.

## Development

The following commands and the `src/`, `scripts/`, `test/`, and `docs/` directories are available in the source repository; the npm package does not include these development files.

```bash
pnpm install    # install development and test dependencies
npm test        # check the client bundle and run offline tests
npm run build   # build the client bundle only
```

`lib/client.js` is a single-file `window.__ModuleLoader__.load` factory, assembled from the ordered `src/client/` fragments by `scripts/build.mjs`. Tests evaluate the generated bundle. See `docs/` in the repository for structure, design, and verification records.

## License

MIT, see [LICENSE](LICENSE).
