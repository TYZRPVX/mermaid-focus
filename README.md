# Mermaid Focus

Read wide Mermaid diagrams in a floating viewer without changing the note or its source. The viewer fits the diagram to the available space and keeps the current reading position when you resize the window after zooming or panning.

## Usage

Hover over a rendered diagram and select the expand icon. In Live Preview it sits next to the native edit button. In Reading view it appears in the upper-right corner. Try it with this diagram in a note.

```mermaid
flowchart LR
  Draft --> Review --> Decision{Approved?}
  Decision -->|Yes| Publish
  Decision -->|No| Draft
```

| Input | Action |
| --- | --- |
| Scroll or pinch | Zoom around the pointer |
| Drag | Pan |
| + or − | Zoom around the center |
| 0 or reset button | Fit the entire diagram |
| 1 | Use the original scale |
| Esc or close button | Return to the note |

Under **Settings → Mermaid Focus**, enable **Show inline zoom controls** to restore the native zoom buttons where available. Use **Reading view button** to keep the expand icon visible in Reading view. You can also adjust contrast, chart colors, and syntax compatibility.

## Installation

Disable Slick Mermaid before enabling Mermaid Focus. Both customize the shared Mermaid renderer, so running them together can cause conflicts.

- For beta testing, add `TYZRPVX/mermaid-focus` in BRAT after a release is available.
- For manual installation, download `main.js`, `styles.css`, and `manifest.json` from [Releases](https://github.com/TYZRPVX/mermaid-focus/releases). Place them in `.obsidian/plugins/mermaid-focus/` inside the vault, reload Obsidian, and enable Mermaid Focus under Community plugins.

Desktop testing covers Live Preview and Reading view on macOS with Obsidian 1.15.1. Mobile and older versions have not been verified. Native toolbar integration depends on Obsidian's rendered markup.

## Development

Use Node.js and npm. Restore the locked dependencies with `npm ci`.

- `npm run dev` watches TypeScript sources and rebuilds the bundle.
- `npm run build` checks types and writes the production bundle to `main.js`.
- `OBSIDIAN_VAULT="/path/to/test-vault" npm run deploy` builds and copies the runtime files and license to a vault with a standard `.obsidian` directory. It leaves settings and the enabled plugin list alone. Reload the plugin to pick up changes.

The toolbar connects rendered diagrams to the viewer. The viewer owns the modal and delegates geometry and input handling to the pan and zoom module. Theme calculation, SVG styling, rendering, and source compatibility are separate modules.

## Credits and license

Mermaid Focus is an independent derivative of [Slick Mermaid 0.1.9](https://github.com/pasevin/obsidian-slick-mermaid/tree/0.1.9) by pasevin. It retains the upstream theme, rendering, and syntax compatibility work. Rex adapted the viewer, zoom behavior, native toolbar integration, and settings for reading larger diagrams.

Released under the [MIT license](LICENSE).
