import type {
  NimiAppScope,
  NimiAppSessionSnapshot,
  NimiScopeChangeReason,
} from '@nimiplatform/app-shell';

export interface ShellScopeChangeDetail {
  readonly scope: NimiAppScope | null;
  readonly viewKey: string | null;
  readonly retained: boolean;
  readonly reason: NimiScopeChangeReason;
}

export interface ShellSessionState {
  readonly scope: NimiAppScope | null;
  readonly viewKey: string | null;
  readonly retained: boolean;
  readonly lastReason: NimiScopeChangeReason | null;
  readonly revoked: boolean;
  readonly revokedReasonCode: string | null;
  /** The currently active admitted view key (kept across transient disconnects of the same view, null in guest mode). */
  readonly activeViewKey: string | null;
  /** Increments whenever private workspace state must be purged (signed-out, revoked, manual-disconnect, session-changed, or cross-account viewKey switch). */
  readonly workspaceEpoch: number;
}

const REVOCATION_REASON_CODES = new Set([
  'RUNTIME_CLIENT_SOURCE_PAUSED',
  'RUNTIME_CLIENT_NOT_ADMITTED',
  'SOURCE_NOT_ALLOWED',
  'RUNTIME_CLIENT_CONTEXT_INVALID',
  'PRIMARY_RUNTIME_BINDING_CHANGED',
  'RUNTIME_CLIENT_SOURCE_CHANGED',
]);

function isExplicitSignOut(snapshot: NimiAppSessionSnapshot): boolean {
  return snapshot.runtime.status === 'disconnected' && snapshot.runtime.reason === 'signed-out';
}

function isRevokedSnapshot(snapshot: NimiAppSessionSnapshot | null | undefined): boolean {
  if (!snapshot || isExplicitSignOut(snapshot)) return false;
  if (snapshot.pendingRevocation) return true;
  if (snapshot.runtime.status === 'connected') return false;
  return REVOCATION_REASON_CODES.has(snapshot.issue?.reasonCode ?? '');
}

function readSnapshotViewKey(snapshot: NimiAppSessionSnapshot | null | undefined, scope: NimiAppScope | null): string | null {
  if (snapshot?.webView?.viewKey) return snapshot.webView.viewKey;
  if (snapshot?.runtime.status === 'connected') return snapshot.runtime.scope.viewKey;
  return scope?.viewKey ?? null;
}

function readSnapshotScope(snapshot: NimiAppSessionSnapshot | null | undefined, fallback: NimiAppScope | null): NimiAppScope | null {
  if (snapshot?.runtime.status === 'connected') return snapshot.runtime.scope;
  if (snapshot?.webView) return snapshot.webView.scope;
  return fallback;
}

export function createInitialShellSessionState(
  snapshot?: NimiAppSessionSnapshot | null,
  scope?: NimiAppScope | null,
): ShellSessionState {
  const revoked = isRevokedSnapshot(snapshot);
  const resolvedScope = revoked ? null : readSnapshotScope(snapshot, scope ?? null);
  const resolvedViewKey = revoked ? null : readSnapshotViewKey(snapshot, resolvedScope);
  return {
    scope: resolvedScope,
    viewKey: resolvedViewKey,
    retained: Boolean(!revoked && snapshot?.webView && !resolvedScope),
    lastReason: null,
    revoked,
    revokedReasonCode: revoked ? (snapshot?.issue?.reasonCode ?? null) : null,
    activeViewKey: resolvedViewKey,
    workspaceEpoch: 0,
  };
}

export function applyScopeChange(
  state: ShellSessionState,
  detail: ShellScopeChangeDetail,
  options?: { readonly carrier?: string; readonly snapshot?: NimiAppSessionSnapshot | null },
): ShellSessionState {
  if (detail.reason === 'connected') {
    const nextViewKey = detail.viewKey ?? detail.scope?.viewKey ?? null;
    const viewChanged = state.activeViewKey !== null && nextViewKey !== state.activeViewKey;
    return {
      scope: detail.scope,
      viewKey: nextViewKey,
      retained: detail.retained,
      lastReason: 'connected',
      revoked: false,
      revokedReasonCode: null,
      activeViewKey: nextViewKey,
      workspaceEpoch: viewChanged ? state.workspaceEpoch + 1 : state.workspaceEpoch,
    };
  }

  if (detail.reason === 'transient-disconnect') {
    const sameRetainedView = detail.retained
      && !state.revoked
      && detail.viewKey !== null
      && (state.activeViewKey === null || detail.viewKey === state.activeViewKey);
    if (sameRetainedView) {
      return {
        ...state,
        scope: null,
        viewKey: detail.viewKey,
        retained: true,
        lastReason: 'transient-disconnect',
        activeViewKey: detail.viewKey,
      };
    }
    const shouldPurge = state.activeViewKey !== null || state.scope !== null;
    return {
      ...state,
      scope: null,
      viewKey: null,
      retained: false,
      lastReason: 'transient-disconnect',
      activeViewKey: null,
      workspaceEpoch: shouldPurge ? state.workspaceEpoch + 1 : state.workspaceEpoch,
    };
  }

  if (detail.reason === 'signed-out') {
    const shouldPurge = state.activeViewKey !== null || state.scope !== null || state.revoked;
    return {
      scope: null,
      viewKey: null,
      retained: false,
      lastReason: 'signed-out',
      revoked: false,
      revokedReasonCode: null,
      activeViewKey: null,
      workspaceEpoch: shouldPurge ? state.workspaceEpoch + 1 : state.workspaceEpoch,
    };
  }

  if (detail.reason === 'revoked') {
    const shouldPurge = state.activeViewKey !== null || state.scope !== null || !state.revoked;
    return {
      scope: null,
      viewKey: null,
      retained: false,
      lastReason: 'revoked',
      revoked: true,
      revokedReasonCode: state.revokedReasonCode,
      activeViewKey: null,
      workspaceEpoch: shouldPurge ? state.workspaceEpoch + 1 : state.workspaceEpoch,
    };
  }

  if (
    detail.reason === 'session-changed'
    && options?.carrier === 'mobile'
    && !state.revoked
    && !isRevokedSnapshot(options.snapshot)
    && options.snapshot?.identity.status === 'signed-in'
    && (
      (options.snapshot.runtime.status === 'disconnected' && !options.snapshot.runtime.reason)
      || options.snapshot.runtime.status === 'connecting'
      || options.snapshot.runtime.status === 'recovering'
    )
    && state.activeViewKey !== null
  ) {
    return {
      ...state,
      scope: null,
      retained: true,
      lastReason: 'session-changed',
    };
  }

  const shouldPurge = state.activeViewKey !== null || state.scope !== null;
  const clearingRevocation = detail.reason === 'manual-disconnect';
  return {
    scope: null,
    viewKey: null,
    retained: false,
    lastReason: detail.reason,
    revoked: clearingRevocation ? false : state.revoked,
    revokedReasonCode: clearingRevocation ? null : state.revokedReasonCode,
    activeViewKey: null,
    workspaceEpoch: shouldPurge ? state.workspaceEpoch + 1 : state.workspaceEpoch,
  };
}

export function applyRevokedEvent(state: ShellSessionState, reasonCode?: string): ShellSessionState {
  const shouldPurge = state.activeViewKey !== null || state.scope !== null;
  return {
    scope: null,
    viewKey: null,
    retained: false,
    lastReason: 'revoked',
    revoked: true,
    revokedReasonCode: reasonCode ?? state.revokedReasonCode,
    activeViewKey: null,
    workspaceEpoch: shouldPurge ? state.workspaceEpoch + 1 : state.workspaceEpoch,
  };
}

export function applySnapshotChange(state: ShellSessionState, snapshot: NimiAppSessionSnapshot): ShellSessionState {
  if (isExplicitSignOut(snapshot)) {
    const shouldPurge = state.activeViewKey !== null || state.scope !== null || state.revoked;
    if (!shouldPurge && state.lastReason === 'signed-out' && !state.retained && state.viewKey === null) {
      return state;
    }
    return {
      scope: null,
      viewKey: null,
      retained: false,
      lastReason: 'signed-out',
      revoked: false,
      revokedReasonCode: null,
      activeViewKey: null,
      workspaceEpoch: shouldPurge ? state.workspaceEpoch + 1 : state.workspaceEpoch,
    };
  }

  if (isRevokedSnapshot(snapshot)) {
    const shouldPurge = state.activeViewKey !== null || state.scope !== null;
    const nextReasonCode = snapshot.issue?.reasonCode ?? state.revokedReasonCode;
    if (state.revoked && !shouldPurge && state.revokedReasonCode === nextReasonCode) {
      return state;
    }
    return {
      scope: null,
      viewKey: null,
      retained: false,
      lastReason: 'revoked',
      revoked: true,
      revokedReasonCode: nextReasonCode,
      activeViewKey: null,
      workspaceEpoch: shouldPurge ? state.workspaceEpoch + 1 : state.workspaceEpoch,
    };
  }

  if (snapshot.identity.status === 'signed-in' && snapshot.runtime.status === 'connected') {
    const nextScope = snapshot.runtime.scope;
    const nextViewKey = snapshot.webView?.viewKey ?? nextScope.viewKey;
    const viewChanged = state.activeViewKey !== null && nextViewKey !== state.activeViewKey;
    if (
      state.scope === nextScope
      && state.viewKey === nextViewKey
      && state.activeViewKey === nextViewKey
      && !state.revoked
      && !state.retained
    ) {
      return state;
    }
    return {
      scope: nextScope,
      viewKey: nextViewKey,
      retained: false,
      lastReason: 'connected',
      revoked: false,
      revokedReasonCode: null,
      activeViewKey: nextViewKey,
      workspaceEpoch: viewChanged ? state.workspaceEpoch + 1 : state.workspaceEpoch,
    };
  }

  if (snapshot.identity.status === 'signed-out' && (state.activeViewKey !== null || state.scope !== null)) {
    return {
      ...state,
      scope: null,
      viewKey: null,
      retained: false,
      activeViewKey: null,
      workspaceEpoch: state.workspaceEpoch + 1,
    };
  }

  return state;
}
