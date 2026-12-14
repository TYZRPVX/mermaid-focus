import { App, Modal, setIcon } from 'obsidian';
import { attachPanZoom } from './pan-zoom';

export class DiagramReader extends Modal {
  private resize?: ResizeObserver;
  constructor(
    app: App,
    private readonly source: SVGSVGElement,
  ) {
    super(app);
  }

  onOpen() {
    this.modalEl.addClass('mermaid-focus-fs-modal');
    const header = this.contentEl.createDiv({
      cls: 'mermaid-focus-reader-header',
    });
    header.createEl('strong', { text: 'Mermaid diagram' });
    header.createSpan({
      text: 'Drag to pan · Scroll or +/− to zoom · 0 to fit · 1 for actual size · Esc to close',
    });
    const stage = this.contentEl.createDiv({ cls: 'mermaid-focus-stage' });
    const reset = this.modalEl.createEl('button', {
      cls: 'clickable-icon mermaid-focus-reset',
    });
    reset.setAttribute('aria-label', 'Fit diagram (0)');
    setIcon(reset, 'rotate-ccw');

    // Keep the original viewBox origin and the already themed diagram.
    const svg = this.source.cloneNode(true) as SVGSVGElement;
    const box = this.source.viewBox.baseVal;
    const width =
      box.width ||
      this.source.width.baseVal.value ||
      this.source.getBBox().width;
    const height =
      box.height ||
      this.source.height.baseVal.value ||
      this.source.getBBox().height;
    for (const [key, value] of Object.entries({
      width: width + 'px',
      height: height + 'px',
      'max-width': 'none',
      'max-height': 'none',
      transform: 'none',
      zoom: '1',
      margin: '0',
      display: 'block',
    }))
      svg.style.setProperty(key, value, 'important');
    const layer = stage.createDiv({ cls: 'mermaid-focus-layer' });
    layer.appendChild(svg);

    this.resize = attachPanZoom(stage, layer, reset, this.scope, width, height);
  }

  onClose() {
    this.resize?.disconnect();
    this.contentEl.empty();
  }
}
