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

export function createInitialShellSessionState(
  snapshot?: NimiAppSessionSnapshot | null,
): ShellSessionState {
  const revoked = Boolean(snapshot?.revoked);
  const view = revoked ? null : snapshot?.view;
  const resolvedViewKey = view?.viewKey ?? null;
  return {
    scope: view?.scope ?? null,
    viewKey: resolvedViewKey,
    retained: view?.scope === null,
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
  if (options?.snapshot?.revoked) return applyRevokedEvent(state, options.snapshot.issue?.reasonCode);
  if (detail.reason === 'connected') {
    const nextViewKey = detail.viewKey;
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
  if (snapshot.revoked) return applyRevokedEvent(state, snapshot.issue?.reasonCode);
  if (snapshot.identity.status === 'signed-out') {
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

  if (snapshot.view) {
    const { scope: nextScope, viewKey: nextViewKey } = snapshot.view;
    const retained = nextScope === null;
    const viewChanged = state.activeViewKey !== null && nextViewKey !== state.activeViewKey;
    if (
      state.scope === nextScope
      && state.viewKey === nextViewKey
      && state.activeViewKey === nextViewKey
      && !state.revoked
      && state.retained === retained
    ) {
      return state;
    }
    return {
      scope: nextScope,
      viewKey: nextViewKey,
      retained,
      lastReason: retained ? 'transient-disconnect' : 'connected',
      revoked: false,
      revokedReasonCode: null,
      activeViewKey: nextViewKey,
      workspaceEpoch: viewChanged ? state.workspaceEpoch + 1 : state.workspaceEpoch,
    };
  }

  return state;
}
