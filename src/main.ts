import { Plugin, MarkdownView } from 'obsidian';
import { MermaidTheme, readTheme, themeFingerprint } from './theme';
import { applyTheme, themeAllVisibleSvgs } from './svg-theme';
import { observeSvgs } from './observer';
import { mountViewerButton } from './toolbar';
import { loadAndPatchMermaid } from './mermaid-hook';
import { renderMermaidBlock } from './renderer';
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  MermaidFocusSettingTab,
} from './settings';
import type { MermaidFocusSettings } from './settings';

const MERMAID_HOST_SELECTORS = ['.mermaid', '.mermaid-preview'].join(',');

export default class MermaidFocusPlugin extends Plugin {
  private observers = new Map<Document, MutationObserver>();
  private unpatchMermaid?: () => void;
  private cachedTheme: MermaidTheme = readTheme();
  private settings: MermaidFocusSettings = { ...DEFAULT_SETTINGS };
  private mermaidPatchVersion = 0;
  private themeRefreshFrame?: number;
  private themeRefreshTimers: number[] = [];
  /** Last palette we fully re-rendered for (not just DOM re-themed). */
  private fingerprintAtLastFullRender = '';

  async onload(): Promise<void> {
    await this.loadSettings();
    this.refreshTheme();
    this.fingerprintAtLastFullRender = themeFingerprint(this.cachedTheme);

    this.addSettingTab(
      new MermaidFocusSettingTab(this.app, this, {
        getSettings: () => this.settings,
        updateSettings: (settings) => this.updateSettings(settings),
        resetSettingsToDefaults: () => this.resetSettingsToDefaults(),
      }),
    );

    // Patch Mermaid before registering our renderer so every render path gets
    // source normalization and theme variables from the first paint.
    try {
      await this.refreshMermaidPatch();
    } catch (error) {
      console.error(
        '[mermaid-focus] Mermaid patch failed; plugin stays enabled',
        error,
      );
    }

    this.registerMarkdownCodeBlockProcessor('mermaid', async (source, el) => {
      await renderMermaidBlock(
        this.app,
        source,
        el,
        () => this.cachedTheme,
        () => this.settings,
      );
    });

    this.registerMarkdownPostProcessor((el) => {
      this.themeContainersWithin(el);
    });

    const watch = (doc: Document) => {
      if (this.observers.has(doc)) return;
      const observer = observeSvgs(
        doc,
        () => this.cachedTheme,
        () => this.settings,
        (svg) => {
          const host = svg.closest<HTMLElement>(MERMAID_HOST_SELECTORS);
          if (host) mountViewerButton(this.app, host, this.settings);
        },
      );
      this.observers.set(doc, observer);
      this.syncZoomControls();
    };
    watch(document);
    this.app.workspace.iterateAllLeaves((leaf) => watch(leaf.view.containerEl.ownerDocument));
    this.registerEvent(this.app.workspace.on('window-open', (_, win) => watch(win.document)));
    this.registerEvent(this.app.workspace.on('window-close', (_, win) => {
      this.observers.get(win.document)?.disconnect();
      this.observers.delete(win.document);
    }));

    this.registerEvent(
      this.app.workspace.on('css-change', () => {
        this.scheduleThemeRefresh();
      }),
    );

    let unloaded = false;
    this.register(() => { unloaded = true; });
    this.app.workspace.onLayoutReady(() => {
      if (unloaded) return;
      this.refreshOpenMarkdownViews();
      this.themeContainersWithin(activeDocument.body);
      const initial = window.setTimeout(() => {
        this.refreshOpenMarkdownViews();
        this.themeContainersWithin(activeDocument.body);
      }, 250);
      const late = window.setTimeout(() => this.themeContainersWithin(activeDocument.body), 1000);
      this.register(() => {
        window.clearTimeout(initial);
        window.clearTimeout(late);
      });
    });
  }

  private syncZoomControls(): void {
    for (const doc of this.observers.keys()) {
      doc.body.classList.toggle('mermaid-focus-hide-zoom', !this.settings.showInlineZoomControls);
    }
  }

  onunload(): void {
    this.mermaidPatchVersion += 1;
    this.clearScheduledThemeRefresh();
    this.unpatchMermaid?.();
    for (const [doc, observer] of this.observers) {
      observer.disconnect();
      doc.body.classList.remove('mermaid-focus-hide-zoom');
      doc.querySelectorAll('.mermaid-focus-fs-btn').forEach((el) => el.remove());
      doc.querySelectorAll('.mermaid-focus-host').forEach((el) => {
        el.removeClass('mermaid-focus-host', 'mermaid-focus-fs-btn-always');
        el.removeAttribute('data-mermaid-focus-fs');
      });
    }
    this.observers.clear();
  }

  private refreshTheme(): void {
    this.cachedTheme = readTheme();
  }

  private async loadSettings(): Promise<void> {
    const raw = (await this.loadData()) as
      | (Partial<MermaidFocusSettings> & Record<string, unknown>)
      | null
      | undefined;
    this.settings = normalizeSettings(raw ?? null);

    // Older saves omitted these keys — Obsidian wouldn't persist them until a
    // setting toggled after upgrade, so reopening Obsidian snapped back to
    // inferred defaults unless we backfill once.
    const staleSave =
      raw !== null &&
      typeof raw === 'object' &&
      (typeof raw.gitGraphLaneStyle !== 'string' ||
        typeof raw.gitGraphBranchDifferentiation !== 'number' ||
        typeof raw.gitGraphContrast !== 'number');
    if (staleSave) {
      await this.saveSettings();
    }
  }

  private async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private async resetSettingsToDefaults(): Promise<void> {
    this.settings = normalizeSettings(null);
    this.syncZoomControls();
    await this.saveSettings();
    void this.forceRerenderMarkdownDiagrams();
  }

  private async updateSettings(
    settings: Partial<MermaidFocusSettings>,
  ): Promise<void> {
    this.settings = normalizeSettings({ ...this.settings, ...settings });
    this.syncZoomControls();
    await this.saveSettings();
    if (settings.showInlineZoomControls !== undefined) return;
    void this.forceRerenderMarkdownDiagrams();
  }

  private refreshRenderedDiagrams(repatchMermaid: boolean): void {
    this.refreshTheme();
    if (repatchMermaid) {
      void this.refreshMermaidPatch();
    }
    themeAllVisibleSvgs(this.cachedTheme, this.settings);
    this.themeContainersWithin(activeDocument.body);
  }

  private schedulePostRenderTheming(): void {
    [100, 400, 1000].forEach((delay) => {
      const timer = window.setTimeout(() => {
        this.themeRefreshTimers = this.themeRefreshTimers.filter(
          (value) => value !== timer,
        );
        this.refreshTheme();
        themeAllVisibleSvgs(this.cachedTheme, this.settings);
        this.themeContainersWithin(activeDocument.body);
      }, delay);
      this.themeRefreshTimers.push(timer);
    });
  }

  /** Re-run Mermaid on every open note so diagrams pick up new themeVariables. */
  private async forceRerenderMarkdownDiagrams(): Promise<void> {
    await this.refreshMermaidPatch();
    this.refreshTheme();
    this.fingerprintAtLastFullRender = themeFingerprint(this.cachedTheme);
    this.refreshOpenMarkdownViews();
    themeAllVisibleSvgs(this.cachedTheme, this.settings);
    this.schedulePostRenderTheming();
  }

  private async attemptThemeChangeRerender(): Promise<boolean> {
    this.refreshTheme();
    const fingerprint = themeFingerprint(this.cachedTheme);
    if (fingerprint === this.fingerprintAtLastFullRender) return false;

    await this.forceRerenderMarkdownDiagrams();
    return true;
  }

  private clearScheduledThemeRefresh(): void {
    if (this.themeRefreshFrame !== undefined) {
      window.cancelAnimationFrame(this.themeRefreshFrame);
      this.themeRefreshFrame = undefined;
    }
    this.themeRefreshTimers.forEach((timer) => window.clearTimeout(timer));
    this.themeRefreshTimers = [];
  }

  private scheduleThemeRefresh(): void {
    this.clearScheduledThemeRefresh();

    void this.attemptThemeChangeRerender().then((rerendered) => {
      if (rerendered) return;

      // Obsidian may apply CSS variables slightly after css-change fires.
      [100, 250, 500].forEach((delay) => {
        const timer = window.setTimeout(() => {
          this.themeRefreshTimers = this.themeRefreshTimers.filter(
            (value) => value !== timer,
          );
          void this.attemptThemeChangeRerender();
        }, delay);
        this.themeRefreshTimers.push(timer);
      });

      // Unrelated css-change — still re-theme whatever is on screen.
      this.themeRefreshFrame = window.requestAnimationFrame(() => {
        this.themeRefreshFrame = undefined;
        this.refreshRenderedDiagrams(false);
      });
    });
  }

  private async refreshMermaidPatch(): Promise<void> {
    const patchVersion = this.mermaidPatchVersion + 1;
    this.mermaidPatchVersion = patchVersion;
    this.unpatchMermaid?.();
    this.unpatchMermaid = undefined;

    const unpatch = await loadAndPatchMermaid(
      () => this.cachedTheme,
      () => this.settings,
    );
    if (patchVersion === this.mermaidPatchVersion) {
      this.unpatchMermaid = unpatch;
      return;
    }

    unpatch();
  }

  private refreshOpenMarkdownViews(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      const view = leaf.view;
      if (!(view instanceof MarkdownView)) return;

      if (view.getMode() === 'preview') {
        view.previewMode.rerender(true);
        return;
      }

      // Live Preview: re-run code block processors after plugin load.
      view.setViewData(view.getViewData(), false);
    });
  }

  private themeContainersWithin(root: ParentNode): void {
    root
      .querySelectorAll<HTMLElement>(MERMAID_HOST_SELECTORS)
      .forEach((host) => {
        const svg = host.querySelector<SVGSVGElement>('svg');
        if (svg) applyTheme(svg, this.cachedTheme, this.settings);
        mountViewerButton(this.app, host, this.settings);
      });
  }
}
