# dsh-think-slider

English | [中文](README.md)

A reasoning-effort UI plugin for DeepSeek Harness (DSH). It adds a level slider to the model menu and configurable styling to the model selector and composer. Adjust settings and preview them on the plugin's detail page.

## Features

- **Level slider:** A slider appears in the model menu's reasoning-effort row. Drag to preview a level and release to submit; choose between snapping to levels and following the pointer. Keyboard controls are also supported. Level dots, hover enlargement, and the level effect can be configured independently. The bubble effect supports Calm or Lively flow, with adjustable count, speed multiplier (0.2–4×), and threshold. With *Fewer bubbles at lower levels* or *Slower flow at lower levels* enabled, the bubble count and flow speed follow the slider position: zero at the threshold level, ramping up to the full count and configured speed at the top level.
- **Menu level text:** Both presets enable coloring that follows the level. It can also be disabled or set to a fixed color, including when the slider is off.
- **Model selector:** A level indicator appears beside the effort label, with its height following the slider position for thinking levels and zero for an off level. It can follow the active colors or use its own fixed color or gradient; gradients span the meter's full height. The label can follow the level color or use a fixed color. The meter and label coloring can be disabled independently. Drag to reorder the effort label, indicator, and model display name; the default puts the model name on the right. When the indicator is off, its ordering item is hidden and its position is retained.
- **Composer:** Configure the border, glow, and floating particles independently: border and glow each have light and dark colors, and floating particles have an adjustable frame rate (10–30 fps, default 30). The model selector and composer have separate settings; existing glow colors inherit their previous border colors.
- **Colors and style presets:** Default and High speed provide base and effect colors as well as decorations; model selector border and glow presets match the composer. Base and custom effect colors can each use a color sampled by level, a fixed color, or a gradient, with separate light and dark values. A slider gradient spans the whole track and is revealed up to the current level. Effect colors apply while the effect is visible; disabling the effect or enabling reduced motion restores the base colors. Colors can be selected or entered as HEX, with three-digit shorthand expanded on blur.
- **Preview:** Edits enter a draft and appear in the preview immediately. Light, dark, and system appearance choices affect the preview only. Select **Save** to apply the draft to sessions, **Discard** to abandon it, or **Reset to defaults** to reset and save all settings immediately. The preview simulates 1–6 thinking levels; actual model levels come from DSH and are not limited by the preview.

Host concepts use the DSH dictionary; if a dictionary or key is unavailable, its key is displayed. Plugin-specific settings use plugin translations.

The preview uses loaded DSH composer and model menu styles when recognized, with a plugin fallback. The menu floats above the model button and the slider sits inside the effort row. The model name comes from the current main session; permission and plan use the host's registered controls and session data when available, without writes. The remaining preview structure and sample levels are assembled by the plugin and may need adjustment if the host structure changes. The model button, slider, and text draft affect only the preview; Send does not submit a message. Model badges use the host Tag and catalog data. The model label extension slot and the official editor are not mounted in the preview.

When no effort is selected, the display follows the model directory’s declared default. If none is declared, or the current level is Default, it uses the Off appearance. Default is not a slider level, and the plugin does not write Off automatically. If the host does not confirm a submitted level within 10 seconds, the plugin restores the display and reports a timeout; an already issued host request is not necessarily canceled.

Existing colors are retained for both appearances. Selecting a preset loads its colors and other style parameters.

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

## Compatibility

- Supports DSH 0.3.x and 0.4.x side by side. Two forks: the session-service inject name probes cordis for `normalizeServiceName` (0.4.x uses the official colon form `remote:session`, 0.3.x falls back to the dot form); official dictionary namespaces are looked up colon-first with a dot fallback (the colon form wins automatically once the official side migrates). Every other surface keeps the same names across versions. `test/compat.test.mjs` pins each form.
- The preview's sticky offset is measured at runtime against its parent containers (`src/client/sticky-top.js`): 0.3.x has no top bar, so it stays 0 (the original page-wide reference); 0.4.x follows the sticky workspace header. No official variables are read, so layout changes are followed automatically; anything unrecognized falls back to 0 (fail-open).
- Ambience outlines (seat and composer) are inset box-shadow rings with zero layout impact: the official composer card is `border:0` with its hairline drawn as an elevation shadow, so a real border would grow it 2px; the hairline turns transparent while the outline is on (the official cardWorkspaceTrigger recipe).
- `engines.dsh` declares only a floor (`>=0.3.0-rc.3`), no upper bound, so unchanged releases are never refused.
- Future cleanup: once the dot-name compatibility layer is removed (see the cordis-associate-colon upgrade guide; or dictionary namespaces migrate to colons), drop the inject-name fallback in `src/client/wiring.js` and the `nsCandidates` fallback in `src/client/i18n.js`, keeping only the colon forms (grep `dsh-compat(` in the source).

## Development

The following commands and the `src/`, `scripts/`, `test/`, and `docs/` directories are available in the source repository; the npm package does not include these development files.

```bash
pnpm install    # install development and test dependencies
npm test        # check the client bundle and run offline tests
npm run test:browser # test DOM interaction against a simulated host in local Chrome
npm run build   # build the client bundle only
```

Browser tests require Node.js 22.4 or later and use `google-chrome` by default; set `CHROME_BIN` to a Chrome or Chromium executable if needed. `npm run perf:browser` also measures a simulated page-update workload.

The ES modules in `src/client/` are bundled by `scripts/build.mjs` into `lib/client.js`, a single-file `window.__ModuleLoader__.load` factory. Tests cover the generated bundle and source algorithms. See `docs/` for structure, design, and verification records.

## License

MIT, see [LICENSE](LICENSE).
