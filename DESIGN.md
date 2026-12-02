# ORION design world

## Direction
**Emergency night office, 2D illustration with soft shading.** Navy, emergency amber, teal LCD. Scenes are SVG built from shapes, with SVG gradients for light and material (wood, metal, paper). No photo-like imagery, AI-generated faces or noise textures. Object positions in each SVG match the hotspots in `web/src/data/scenes.json`; phone, paper, cabinet and door must stay recognisable.

The interface has five selectable themes over one shared structure. The default is **Lối Thoát Nạn**. A theme changes tokens, type and a few signature surfaces; it never changes layout, copy or hotspot positions.

## Themes
Chosen on the title screen or in Settings, stored as `settings.theme` in the save (`web/src/engine/theme.ts`), applied as `data-theme` on `<html>`. Tokens and per-theme rules live in `web/src/styles/themes.css`.

| id | Name | Head font | Body font | Character |
|---|---|---|---|---|
| `exit` | Lối Thoát Nạn | Barlow Condensed | Barlow | Enamel exit sign: green title plate with a white inner rule, uppercase-weight headings |
| `dossier` | Hồ Sơ 0711 | Source Serif 4 | Barlow | Cream paper slips in a case file, red stamp-colored primary button |
| `acetate` | Sổ Tay Tab Acetate | Archivo | Archivo | Manual with coloured section tabs; each panel has a hue-coded top rule; steps easing, 90ms press |
| `section` | Mặt Cắt Tòa Nhà | Roboto Slab | Archivo | Drawing-sheet grid on panels, square corners, amber rule under headings |
| `canon` | Tối giản | Archivo | Archivo | Dark surfaces, square buttons, one amber accent |

All fonts are self-hosted through `@fontsource` (`web/src/styles/fonts.ts`), each with a Vietnamese subset so diacritics do not fall back to a system font. Do not load fonts from a CDN.

## Tokens
Every themed surface reads `--t-*` variables: `--t-bg`, `--t-surface`, `--t-surface-2`, `--t-ink`, `--t-dim`, `--t-line`, `--t-line-strong`, `--t-accent`, `--t-accent-deep`, `--t-accent-ink`, `--t-signal`, `--t-warn`, `--t-paper`, `--t-paper-ink`, `--t-radius`, `--t-shadow`, `--t-head`, `--t-body`. The older variables (`--amber`, `--fog`, `--font`, …) are aliased to these in `themes.css`, so legacy CSS follows the theme.

Rules that hold for every theme:
- Text at 12px or larger; sentence case labels, no wide-tracked uppercase.
- Body text, HUD labels and bubble speaker names meet 4.5:1 against their surface. Bubble speaker colour is mixed toward the paper ink, not used raw.
- Numbers use tabular figures.

## Surfaces
- Page stage and puzzle, phone and settings sheets: 1px themed border, `--t-radius`, theme shadow.
- Dialogue: paper-coloured bubble on `--t-paper`; ORION lines use the dark surface.
- HUD: solid bar, square-ish controls, no pill or glass.
- Hotspot: transparent over the art; the name and glow appear on hover, focus or hint.

## Motion
Press translate and scale, sheets rise, panel reveal ease-out. `prefers-reduced-motion` and the in-game reduced-motion setting cut animation. The `acetate` theme uses stepped easing.

## Ban
Purple gradients on surfaces, nested cards, prop label boxes over the scene, glass `backdrop-filter` overlays, `transition: all`, emoji as icons, one-sided thick accent borders on rounded boxes (the detector flags these; round the element to 0 or use an inset shadow).
