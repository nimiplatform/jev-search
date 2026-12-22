import { runInNewContext } from 'node:vm';
import { build } from 'vite';
import { describe, expect, it, vi } from 'vitest';
import { THEME_SURFACE, paintThemeColor, themeScript } from '@/components/theme-toggle';

describe('theme before first paint', () => {
  it('ships the tested script as a blocking same-origin asset for Hosted Web', async () => {
    const bundle = await build({
      configFile: 'vite.web.config.ts',
      mode: 'web-release',
      build: { write: false },
      logLevel: 'silent',
    });
    if (Array.isArray(bundle) || !('output' in bundle)) throw new Error('Expected a single Web bundle');
    const index = bundle.output.find((file) => file.fileName === 'index.html');
    if (index?.type !== 'asset') throw new Error('Missing Web entry');
    const head = index.source.toString().split('</head>')[0];
    const script = bundle.output.find((file) => file.type === 'asset' && file.source.toString() === themeScript);
    expect(script?.fileName).toMatch(/^_releases\//);
    expect(head).toContain(`<script src="/${script?.fileName}"></script>`);
  });

  it.each([
    { stored: null, systemDark: true, dark: true, preference: undefined },
    { stored: null, systemDark: false, dark: false, preference: undefined },
    { stored: 'light', systemDark: true, dark: false, preference: 'light' },
    { stored: 'dark', systemDark: false, dark: true, preference: 'dark' },
    { stored: 'invalid', systemDark: true, dark: true, preference: undefined },
    { stored: 'blocked', systemDark: true, dark: true, preference: undefined },
  ])('resolves $stored with systemDark=$systemDark', ({ stored, systemDark, dark, preference }) => {
    const classes = new Set<string>();
    const root = {
      dataset: {} as Record<string, string>,
      classList: {
        toggle(name: string, enabled: boolean) {
          if (enabled) classes.add(name);
          else classes.delete(name);
        },
      },
    };
    runInNewContext(themeScript, {
      document: { documentElement: root },
      localStorage: {
        getItem(key: string) {
          expect(key).toBe('jev-theme');
          if (stored === 'blocked') throw new Error('Storage unavailable');
          return stored;
        },
      },
      matchMedia(query: string) {
        expect(query).toBe('(prefers-color-scheme: dark)');
        return { matches: systemDark };
      },
    });
    expect(classes.has('dark')).toBe(dark);
    expect(root.dataset.theme).toBe(preference);
    expect(root.dataset.nimiScheme).toBe(dark ? 'dark' : 'light');
  });

  it('paints the status bar to match the resolved surface', () => {
    const meta = { content: '#ffffff', setAttribute(name: string, value: string) {
      if (name === 'content') this.content = value;
    } };
    const classes = new Set<string>();
    runInNewContext(themeScript, {
      document: {
        documentElement: {
          dataset: {} as Record<string, string>,
          classList: {
            toggle(_name: string, enabled: boolean) {
              if (enabled) classes.add('dark');
              else classes.delete('dark');
            },
            contains(name: string) { return classes.has(name); },
          },
        },
        querySelector(selector: string) {
          expect(selector).toBe('meta[name="theme-color"]');
          return meta;
        },
      },
      localStorage: { getItem: () => 'dark' },
      matchMedia: () => ({ matches: false }),
    });
    expect(meta.content).toBe('#191619');
  });
});

describe('theme-color after interaction', () => {
  it('writes the matching surface onto the existing meta tag', () => {
    const meta = { setAttribute: vi.fn() };
    const dataset: Record<string, string> = {};
    vi.stubGlobal('document', { documentElement: { dataset }, querySelector: () => meta });
    paintThemeColor(true);
    expect(dataset.nimiScheme).toBe('dark');
    expect(meta.setAttribute).toHaveBeenCalledWith('content', THEME_SURFACE.dark);
    paintThemeColor(false);
    expect(dataset.nimiScheme).toBe('light');
    expect(meta.setAttribute).toHaveBeenCalledWith('content', THEME_SURFACE.light);
    vi.unstubAllGlobals();
  });
});
