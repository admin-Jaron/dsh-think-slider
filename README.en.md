# dsh-think-slider

English | [中文](README.md)

A **reasoning-level UI plugin** for DeepSeek Harness (DSH): the effort slider inside the
model menu, the Think energy bars on the model seat, and composer ambience — with the
whole look **adjustable on the plugin's detail page** (start from either preset, ZCode
normal or HighSpeed, then tune colors, gradients, bubbles, borders, glow and particles
with a live preview and draft/save). Pure configuration plugin: one theme, no
auto-switching.

## Features

1. **Menu slider** — a capsule track under the model menu's reasoning-effort row: white
   thumb, level dots (hover grow, optional), a bubble effect rising at the top level (count/speed/threshold configurable).
   Discrete dragging, **commits on release**, auto-rollback if the host does not confirm
   within 10s; the menu and model-button labels, meter and text color follow the drag preview.
   The meter and text-color switches work independently. Pointer handling is taken over so
   the official menu behavior is untouched.
   An unset effort uses the Off appearance without adding a Default level or writing Off;
   the actual default strength is determined by the model.
2. **Model seat Think styling** — energy bars beside the effort name (spring refill,
   counting only "thinking" levels) + effort text that follows the level color or uses a fixed color (independent switch).
3. **Composer ambience** — border + four-layer glow + 96 floating particles (a
   HighSpeed-style look, all optional); seat and composer are two independent configs.
4. **Adjustable styles** — the detail-page settings card:
   - two theme presets: **ZCode** (green→blue, no ambience, 12 bubbles) /
     **HighSpeed** (blue→purple, full ambience, 32 bubbles);
   - every theme field editable: color range, gradient color space
     (OKLab/OKLCH/sRGB), top-level gradient (threshold/pair), bubbles
     (count/speed/threshold), meter colors (follow/fixed/gradient), effort text colors (follow/fixed), seat and composer
     borders (light/dark) and glow, particles (light/dark);
   - live preview + draft/save/reset, changes visible immediately.

## Settings storage

Settings live in DSH's localStorage (key `dsh-think-slider.settings`, versioned, with
automatic legacy-key migration). Uninstalling does not clear the key; reinstalling reuses
prior settings. To wipe it: DevTools → Application → Local Storage → delete the key.

## Coexistence

If the target row already holds another reasoning-slider plugin (`.ces-inline` /
`.sse-inline` / `.zshs-inline`), this plugin **yields**; they can be enabled together
without fighting (the slider row yields; visual decorations do not — keep one of a kind
enabled). `prefers-reduced-motion: reduce` freezes bubbles/scrolling/springs.

## Install and use

Published on npm as `dsh-think-slider`; either path works:

```sh
# CLI (web profile shown; replace the profile name for others)
dsh plugin --profile web add dsh-think-slider
```

Or in DSH Desktop: **Plugins → Add plugin → Install third-party plugin**, enter the
package name `dsh-think-slider` (pick this directory for local development). Open a
**new session**, open the model menu from the composer, and the slider appears under
the reasoning-effort row; adjust styles on this plugin's detail page.

## Development

```bash
pnpm install    # react trio for tests only
npm test        # builds src/client → lib/client.js, then offline assertions + real-React render smokes
npm run build   # build only (zero-dependency, idempotent)
```

Client artifact contract: `lib/client.js` is a single-file `window.__ModuleLoader__.load`
factory; source is split into ordered modules in `src/client/` (fragments of one factory
closure) and concatenated by `scripts/build.mjs`; tests evaluate the real artifact. See
`docs/STRUCTURE.md` for layout and naming, `docs/DESIGN.md` for the technical design,
`docs/CONFIG-DESIGN.md` for the configuration model, `docs/AUDIT.md` for the per-item
ZCode visual replication reference, and `docs/VERIFY.md` for verification status.

## License

MIT, see [LICENSE](LICENSE).
