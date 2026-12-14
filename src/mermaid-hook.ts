import { loadMermaid } from 'obsidian';
import {
  MermaidTheme,
  isLightCanvas,
  resolveDiagramTheme,
  sanitizeThemeForMermaid,
} from './theme';
import {
  normalizeMermaidSource,
  type MermaidNormalizeOptions,
} from './source-normalizer';
import type { MermaidFocusSettings } from './settings';

/**
 * Obsidian bundles a single Mermaid instance and exposes it as `window.mermaid`.
 * Every time it renders a diagram it goes through `mermaid.render(...)` after
 * applying the active configuration via `mermaid.initialize(...)`.
 *
 * Strategy: monkey-patch `mermaid.initialize` so any future call (Obsidian's
 * own re-init on theme/CSS change) MERGES our theme variables into Mermaid's
 * config. This way diagrams come out themed on the FIRST paint — we don't
 * fight Chromium's `contain: paint` cache because we never need to re-paint.
 */

interface MermaidLike {
  initialize: (config: Record<string, unknown>) => void;
  render: (id: string, source: string, container?: Element) => unknown;
  __mermaidFocusPatched?: boolean;
  __mermaidFocusLastConfig?: Record<string, unknown>;
}

const buildThemeVariables = (theme: MermaidTheme): Record<string, string> => ({
  // Base palette — Mermaid 11 derives most colors from these
  background: theme.canvas,
  primaryColor: theme.nodeFill,
  primaryBorderColor: theme.nodeStroke,
  primaryTextColor: theme.textColor,
  secondaryColor: theme.nodeFill,
  secondaryBorderColor: theme.nodeStroke,
  secondaryTextColor: theme.textColor,
  tertiaryColor: theme.clusterFill,
  tertiaryBorderColor: theme.clusterStroke,
  tertiaryTextColor: theme.textColor,
  // Edges + labels
  lineColor: theme.edgeStroke,
  edgeLabelBackground: theme.edgeLabelBg,
  textColor: theme.textColor,
  nodeBorder: theme.nodeStroke,
  clusterBkg: theme.clusterFill,
  clusterBorder: theme.clusterStroke,
  // Sequence / class / state diagrams
  mainBkg: theme.nodeFill,
  errorBkgColor: theme.nodeFill,
  errorTextColor: theme.textColor,
  // Misc
  noteBkgColor: theme.clusterFill,
  noteBorderColor: theme.nodeStroke,
  noteTextColor: theme.textColor,
  // ER diagrams render table-like attribute rows with dedicated variables.
  entityBkg: theme.nodeFill,
  entityBorder: theme.nodeStroke,
  attributeBackgroundColorOdd: theme.nodeFill,
  attributeBackgroundColorEven: theme.clusterFill,
  attributeBorderColor: theme.nodeStroke,
  relationshipColor: theme.edgeStroke,
  // Sequence diagrams — inline actor rects ignore generic node rules without these
  actorBkg: theme.nodeFill,
  actorBorder: theme.nodeStroke,
  actorTextColor: theme.textColor,
  actorLineColor: theme.edgeStroke,
  signalColor: theme.textColor,
  signalTextColor: theme.textColor,
  labelBoxBkgColor: theme.nodeFill,
  labelBoxBorderColor: theme.nodeStroke,
  loopTextColor: theme.textColor,
  activationBkgColor: theme.nodeFill,
  activationBorderColor: theme.nodeStroke,
});

const initializeMermaidSafely = (
  mermaid: MermaidLike,
  initialize: (config: Record<string, unknown>) => void,
  config: Record<string, unknown>,
): void => {
  try {
    initialize(config);
  } catch (error) {
    console.error('[mermaid-focus] mermaid.initialize failed', error);
  }
};

const buildConfig = (theme: MermaidTheme): Record<string, unknown> => {
  const safe = sanitizeThemeForMermaid(theme);
  return {
    theme: 'base',
    themeVariables: {
      ...buildThemeVariables(safe),
      darkMode: !isLightCanvas(safe),
    },
    flowchart: {
      htmlLabels: true,
      curve: 'basis',
    },
    securityLevel: 'strict',
  };
};

const findMermaid = (): MermaidLike | undefined => {
  const w = window as unknown as { mermaid?: MermaidLike };
  return w.mermaid;
};

const normalizeOptionsFromSettings = (
  settings: MermaidFocusSettings,
): MermaidNormalizeOptions => ({
  normalizeFlowchartLabels: settings.compatNormalizeFlowchartLabels,
  normalizeEscapedNewlines: settings.compatNormalizeEscapedNewlines,
});

/**
 * Patch mermaid.initialize so every call merges our theme. Returns a cleanup
 * function that restores the original initialize.
 */
export const patchMermaid = (
  getTheme: () => MermaidTheme,
  getSettings: () => MermaidFocusSettings,
): (() => void) => {
  const mermaid = findMermaid();
  if (!mermaid) {
    console.warn('[mermaid-focus] window.mermaid not available; skipping hook');
    return () => undefined;
  }
  const themedForMermaid = (): MermaidTheme =>
    resolveDiagramTheme(getTheme(), getSettings());

  const original = mermaid.initialize;
  const originalRender = mermaid.render;

  const applyThemedConfig = (): void => {
    const finalConfig = buildConfig(themedForMermaid());
    mermaid.__mermaidFocusLastConfig = finalConfig;
    initializeMermaidSafely(mermaid, original.bind(mermaid), finalConfig);
  };

  if (mermaid.__mermaidFocusPatched) {
    // Re-apply with current theme even if already patched (e.g. plugin reload)
    applyThemedConfig();
    return () => undefined;
  }

  mermaid.__mermaidFocusPatched = true;

  let active = true;
  const merged = (incoming: Record<string, unknown>): void => {
    if (!active) return original.call(mermaid, incoming);
    applyThemedConfig();
  };

  mermaid.initialize = merged;
  const render: MermaidLike['render'] = (id, source, container) =>
    originalRender.call(
      mermaid,
      id,
      active ? normalizeMermaidSource(
        source,
        normalizeOptionsFromSettings(getSettings()),
      ) : source,
      container,
    );
  mermaid.render = render;

  // Force an immediate re-init so any future renders pick up our theme.
  applyThemedConfig();

  return () => {
    active = false;
    if (mermaid.initialize === merged) {
      mermaid.initialize = original;
    }
    if (mermaid.render === render) mermaid.render = originalRender;
    delete mermaid.__mermaidFocusLastConfig;
    mermaid.__mermaidFocusPatched = false;
  };
};

export const loadAndPatchMermaid = async (
  getTheme: () => MermaidTheme,
  getSettings: () => MermaidFocusSettings,
): Promise<() => void> => {
  await loadMermaid();
  return patchMermaid(getTheme, getSettings);
};
