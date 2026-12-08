import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  getNimiShell,
  waitForNimiShell,
  type NimiAppSession,
  type NimiAppSessionSnapshot,
  type NimiShellElement,
} from '@nimiplatform/app-shell';

const INITIAL_SNAPSHOT: NimiAppSessionSnapshot = Object.freeze({
  identity: { status: 'checking' as const },
  runtime: { status: 'disconnected' as const },
  busy: 'none' as const,
  issue: null,
  pendingRevocation: false,
  webView: null,
});

export interface JevNimiShellContextValue {
  readonly shell: NimiShellElement | null;
  readonly session: NimiAppSession | null;
  readonly snapshot: NimiAppSessionSnapshot;
}

const JevNimiShellContext = createContext<JevNimiShellContextValue | null>(null);

export function NimiShellProvider({ children }: { readonly children: ReactNode }) {
  const [shell, setShell] = useState<NimiShellElement | null>(() => {
    const existing = getNimiShell();
    return existing?.ready ? existing : null;
  });
  const [snapshot, setSnapshot] = useState<NimiAppSessionSnapshot>(() => {
    const existing = getNimiShell();
    return existing?.ready ? existing.snapshot : INITIAL_SNAPSHOT;
  });

  useEffect(() => {
    const controller = new AbortController();
    let mountedShell: NimiShellElement | null = null;

    const onStateChange = (event: Event) => {
      const detail = (event as CustomEvent<{ readonly snapshot: NimiAppSessionSnapshot }>).detail;
      if (detail?.snapshot) {
        setSnapshot(detail.snapshot);
      } else if (mountedShell) {
        setSnapshot(mountedShell.snapshot);
      }
    };
    const onScopeChange = () => {
      if (mountedShell) setSnapshot(mountedShell.snapshot);
    };

    const bindShell = (el: NimiShellElement) => {
      if (controller.signal.aborted) return;
      mountedShell = el;
      setShell(el);
      setSnapshot(el.snapshot);
      el.addEventListener('nimi:state-change', onStateChange);
      el.addEventListener('nimi:scope-change', onScopeChange);
    };

    const existing = getNimiShell();
    if (existing?.ready) {
      bindShell(existing);
    } else {
      void waitForNimiShell({ signal: controller.signal, timeoutMs: 0 })
        .then(bindShell)
        .catch(() => undefined);
    }

    return () => {
      controller.abort();
      if (mountedShell) {
        mountedShell.removeEventListener('nimi:state-change', onStateChange);
        mountedShell.removeEventListener('nimi:scope-change', onScopeChange);
      }
    };
  }, []);

  const value = useMemo<JevNimiShellContextValue>(
    () => ({
      shell,
      session: shell?.session ?? null,
      snapshot,
    }),
    [shell, snapshot],
  );

  return <JevNimiShellContext.Provider value={value}>{children}</JevNimiShellContext.Provider>;
}

export function useNimiShell(): JevNimiShellContextValue {
  const value = useContext(JevNimiShellContext);
  if (!value) {
    throw new Error('useNimiShell must be used inside <NimiShellProvider>');
  }
  return value;
}
