# Mermaid Focus

**Big diagrams. Comfortable reading.**

Open a Mermaid diagram in a floating viewer, zoom into a decision, and follow its branches without leaving your Obsidian note.

![Obsidian desktop 1.15.1 or later](https://img.shields.io/badge/Obsidian-desktop%201.15.1%2B-6956b9?style=flat-square)
[![Latest release](https://img.shields.io/github/v/release/TYZRPVX/mermaid-focus?style=flat-square)](https://github.com/TYZRPVX/mermaid-focus/releases/latest)
[![MIT license](https://img.shields.io/badge/license-MIT-596170?style=flat-square)](LICENSE)

![Before, the full delivery pipeline fits on one line. After, the viewer shows the three test branches and where a failed build goes.](docs/images/before-after.png)

[**Download latest release**](https://github.com/TYZRPVX/mermaid-focus/releases/latest) · [Installation](#installation) · [Keyboard shortcuts](#keyboard-shortcuts)

## Why Mermaid Focus?

Can you see where a failed test sends the build in the diagram above? Fitting a whole pipeline into a note makes the labels tiny. Open the viewer, point at **All green?**, and zoom in to trace the **No** branch back to **Build**.

## Features

- **Read the whole diagram or just one branch.** Start with a fitted view of a wide flowchart or a tall sequence diagram. Press `1` to see it at its original scale.
- **Zoom around the pointer.** Keep a decision in sight as you scroll, then drag to follow the next connection.
- **Keep your place.** After you zoom or pan, resizing the window keeps the same part of the diagram in the center.
- **Stay in your note.** Open the viewer in Live Preview or Reading view. Press Esc to return. The Markdown source stays untouched.
- **Match your workspace.** Adjust chart colors and contrast for your theme.

## Getting started

Hover over a rendered Mermaid block. In **Live Preview**, click the diagonal arrows just to the left of the edit button. In **Reading view**, look in the upper-right corner of the diagram.

![The expand button next to the code edit button in Live Preview](docs/images/open-viewer.png)

<details>
<summary>Try the delivery pipeline in your own note</summary>

Copy this entire block into a note, then move the cursor outside the block.

````markdown
```mermaid
flowchart LR
  A[Plan] --> B[Develop] --> C[Code review] --> D{Approved?}
  D -->|No| B
  D -->|Yes| E[Build]
  E --> F[Unit tests] & G[Integration tests] & H[UI tests]
  F & G & H --> I{All green?}
  I -->|Yes| J[Staging] --> K[QA review] --> L[Production] --> M[Monitor]
  I -->|No| N[Fix build] --> E
```
````

</details>

## Installation

1. Download **main.js**, **manifest.json**, and **styles.css** from the [latest release](https://github.com/TYZRPVX/mermaid-focus/releases/latest).
2. In your vault, create `.obsidian/plugins/mermaid-focus/` and place all three files directly inside it.
3. Disable **Slick Mermaid** if you use it. Reload Obsidian.
4. Open **Settings → Community plugins**, allow community plugins if prompted, and enable **Mermaid Focus**.

To update, replace those three files and reload Obsidian. Leave `data.json` in place to keep your settings.

## Keyboard shortcuts

| Input | Action |
| --- | --- |
| Scroll or pinch | Zoom around the pointer |
| Drag | Pan |
| <kbd>+</kbd> / <kbd>−</kbd> | Zoom around the center |
| <kbd>0</kbd> or the reset button | Fit the whole diagram |
| <kbd>1</kbd> | Restore original scale |
| <kbd>Esc</kbd> or the close button | Return to the note |

## Customization

In **Settings → Mermaid Focus**, use **Reading view button** to keep the expand icon visible. Enable **Show inline zoom controls** to restore Obsidian’s own zoom buttons where available. You can also tune chart colors, contrast, and syntax compatibility.

| Light theme · default nodes | Dark theme · custom decision colors |
| --- | --- |
| ![Pipeline in light mode](docs/images/light-theme.png) | ![Pipeline in dark mode](docs/images/dark-theme.png) |

## Compatibility

Desktop only. Requires Obsidian 1.15.1 or later. Tested on macOS with Obsidian 1.15.1.

Mermaid Focus and Slick Mermaid both customize the shared Mermaid renderer. Enable only one at a time. The Live Preview button uses Obsidian’s native toolbar, so its position may change in future versions.

## Development

Use Node.js and npm. Run `npm ci` to restore the locked dependencies.

- `npm run dev` watches TypeScript sources and rebuilds the bundle.
- `npm run build` checks types and writes the production bundle to `main.js`.
- `OBSIDIAN_VAULT="/path/to/test-vault" npm run deploy` builds and copies the plugin and license into a test vault. Reload the plugin to pick up changes.

## Credits & license

[**pasevin**](https://github.com/pasevin) created [Slick Mermaid 0.1.9](https://github.com/pasevin/obsidian-slick-mermaid/tree/0.1.9) and contributed the original rendering, theme, and syntax compatibility code inherited by this project. **Rex** developed Mermaid Focus from that work, adapting the viewer, cursor-centered zoom, resize behavior, toolbar integration, and settings.

Released under the [MIT license](LICENSE).
