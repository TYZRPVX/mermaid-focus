import { App, setIcon } from 'obsidian';
import type { MermaidFocusSettings } from './settings';
import { DiagramReader } from './viewer';

export function mountViewerButton(
  app: App,
  host: HTMLElement,
  settings: MermaidFocusSettings,
) {
  host.classList.add('mermaid-focus-host');
  host.classList.toggle(
    'mermaid-focus-fs-btn-always',
    settings.expandButtonVisibility === 'always',
  );
  host.setAttribute('data-mermaid-focus-fs', 'true');
  const block = host.closest('.cm-embed-block');
  const edit = block?.querySelector(
    ':scope > .embed-actions > .edit-block-button',
  );
  const inline = host.querySelector('.mermaid-focus-fs-btn');
  if (edit) {
    inline?.remove();
    if (edit.parentElement?.querySelector('.mermaid-focus-fs-btn')) return;
  } else if (inline) return;
  const button = host.ownerDocument.createElement('button');
  button.type = 'button';
  button.className =
    'mermaid-focus-fs-btn ' + (edit ? 'embed-action' : 'clickable-icon');
  setIcon(button, 'maximize-2');
  button.createSpan({
    cls: 'mermaid-focus-label',
    text: 'Open diagram viewer',
  });
  if (edit) edit.before(button);
  else host.appendChild(button);
  button.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const diagram = edit ? block?.querySelector('.mermaid-focus-host') : host;
    const svg = diagram?.querySelector<SVGSVGElement>(
      'svg:not(.pele-zoom svg, .mermaid-focus-fs-btn svg)',
    );
    if (svg) new DiagramReader(app, svg).open();
  });
}
