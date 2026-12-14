import { App, loadMermaid } from 'obsidian';
import { applyTheme } from './svg-theme';
import { MermaidTheme } from './theme';
import { mountViewerButton } from './toolbar';
import type { MermaidFocusSettings } from './settings';

interface MermaidRenderResult {
  svg: string;
  bindFunctions?: (element: Element) => void;
}

interface MermaidLike {
  render: (
    id: string,
    source: string,
    container?: Element,
  ) => Promise<MermaidRenderResult> | MermaidRenderResult;
}

let renderCounter = 0;

const getMermaid = async (): Promise<MermaidLike | undefined> => {
  const w = window as unknown as { mermaid?: MermaidLike };
  return w.mermaid ?? ((await loadMermaid()) as MermaidLike);
};

const makeRenderId = (): string => {
  renderCounter += 1;
  return `mermaid-focus-${Date.now()}-${renderCounter}`;
};

const parseSvg = (svgText: string): SVGSVGElement | null => {
  const document = new DOMParser().parseFromString(svgText.trim(), 'text/html');
  const svg = document.querySelector('svg');
  return svg?.instanceOf(SVGSVGElement) ? svg : null;
};

export const renderMermaidBlock = async (
  app: App,
  source: string,
  el: HTMLElement,
  getTheme: () => MermaidTheme,
  getSettings: () => MermaidFocusSettings,
): Promise<void> => {
  const mermaid = await getMermaid();
  if (!mermaid) {
    el.setText('Mermaid Focus: Mermaid is not available on window.');
    return;
  }

  const host = el.createDiv({ cls: 'mermaid mermaid-focus-rendered' });
  const renderHost = el.ownerDocument.body.createDiv({
    cls: 'mermaid-focus-measure-host',
  });

  try {
    const result = await mermaid.render(makeRenderId(), source, renderHost);
    const svg = parseSvg(result.svg);
    if (!svg) {
      host.setText('Mermaid Focus: Mermaid returned invalid SVG.');
      return;
    }

    host.empty();
    host.appendChild(svg);
    applyTheme(svg, getTheme(), getSettings());
    result.bindFunctions?.(host);
    mountViewerButton(app, host, getSettings());
  } catch (err) {
    host.empty();
    host.createEl('pre', {
      cls: 'mermaid-focus-error',
      text: err instanceof Error ? err.message : String(err),
    });
  } finally {
    renderHost.remove();
  }
};
