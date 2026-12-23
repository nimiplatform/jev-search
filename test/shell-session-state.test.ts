import { describe, expect, it } from 'vitest';
import type { NimiAppScope, NimiAppSessionSnapshot } from '@nimiplatform/app-shell';
import type { NimiAppRuntimeClient } from '@nimiplatform/sdk/app';
import {
  applyRevokedEvent,
  applyScopeChange,
  applySnapshotChange,
  createInitialShellSessionState,
} from '@/lib/shell-session-state';

const features = { modelSettings: true, localAgents: false, agentManagement: false };

function makeScope(viewKey: string): NimiAppScope {
  return {
    client: {} as NimiAppRuntimeClient,
    features,
    signal: new AbortController().signal,
    viewKey,
  };
}

function signedOutSnapshot(reason?: 'signed-out' | 'manual-disconnect'): NimiAppSessionSnapshot {
  return {
    identity: { status: 'signed-out' },
    runtime: { status: 'disconnected', ...(reason ? { reason } : {}) },
    busy: 'none',
    issue: null,
    pendingRevocation: false,
    revoked: false,
    view: null,
    webView: null,
  };
}

describe('shell session lifecycle', () => {
  it('retains guest input at first sign-in but clears account input even before a PC view exists', () => {
    const guest = createInitialShellSessionState(signedOutSnapshot());
    const pending = (viewKey: string): NimiAppSessionSnapshot => ({
      ...signedOutSnapshot(),
      identity: { status: 'signed-in', viewKey, user: null, signal: new AbortController().signal },
      runtime: { status: 'connecting' },
    });
    const first = applySnapshotChange(guest, pending('account-a'));
    expect(first.workspaceEpoch).toBe(guest.workspaceEpoch);
    const afterSignOut = applySnapshotChange(first, signedOutSnapshot());
    expect(afterSignOut.workspaceEpoch).toBe(first.workspaceEpoch + 1);
    expect(applySnapshotChange(afterSignOut, signedOutSnapshot()).workspaceEpoch).toBe(afterSignOut.workspaceEpoch);
    expect(applySnapshotChange(first, pending('account-b')).workspaceEpoch).toBe(first.workspaceEpoch + 1);
  });

  it('starts cleanly in guest mode and preserves guest drafts on initial connection', () => {
    const guest = createInitialShellSessionState(signedOutSnapshot());
    expect(guest).toMatchObject({
      scope: null,
      viewKey: null,
      retained: false,
      revoked: false,
      activeViewKey: null,
      workspaceEpoch: 0,
    });

    const scopeA = makeScope('view-a');
    const connected = applyScopeChange(guest, {
      scope: scopeA,
      viewKey: 'view-a',
      retained: false,
      reason: 'connected',
    });
    expect(connected).toMatchObject({
      scope: scopeA,
      viewKey: 'view-a',
      activeViewKey: 'view-a',
      revoked: false,
      workspaceEpoch: 0,
    });
  });

  it('preserves workspace state across transient disconnect and same-view reconnect', () => {
    const scope1 = makeScope('view-a');
    let state = applyScopeChange(createInitialShellSessionState(), {
      scope: scope1,
      viewKey: 'view-a',
      retained: false,
      reason: 'connected',
    });

    state = applyScopeChange(state, {
      scope: null,
      viewKey: 'view-a',
      retained: true,
      reason: 'transient-disconnect',
    });
    expect(state).toMatchObject({
      scope: null,
      viewKey: 'view-a',
      retained: true,
      lastReason: 'transient-disconnect',
      activeViewKey: 'view-a',
      revoked: false,
      workspaceEpoch: 0,
    });

    const scope2 = makeScope('view-a');
    state = applyScopeChange(state, {
      scope: scope2,
      viewKey: 'view-a',
      retained: true,
      reason: 'connected',
    });
    expect(state).toMatchObject({
      scope: scope2,
      activeViewKey: 'view-a',
      revoked: false,
      workspaceEpoch: 0,
    });
  });

  it('purges private state on revocation and clears revocation on explicit signed-out', () => {
    const scopeA = makeScope('view-a');
    let state = applyScopeChange(createInitialShellSessionState(), {
      scope: scopeA,
      viewKey: 'view-a',
      retained: false,
      reason: 'connected',
    });

    state = applyRevokedEvent(state, 'RUNTIME_CLIENT_SOURCE_PAUSED');
    expect(state).toMatchObject({
      scope: null,
      viewKey: null,
      retained: false,
      revoked: true,
      revokedReasonCode: 'RUNTIME_CLIENT_SOURCE_PAUSED',
      activeViewKey: null,
      workspaceEpoch: 1,
    });

    // Duplicate scope-change 'revoked' after nimi:revoked does not double-purge.
    state = applyScopeChange(state, {
      scope: null,
      viewKey: null,
      retained: false,
      reason: 'revoked',
    });
    expect(state.revoked).toBe(true);
    expect(state.workspaceEpoch).toBe(1);

    // Explicit sign-out via nimi:state-change (even when scope/viewKey stay null) clears revocation cleanly.
    state = applySnapshotChange(state, signedOutSnapshot('signed-out'));
    expect(state).toMatchObject({
      scope: null,
      viewKey: null,
      retained: false,
      lastReason: 'signed-out',
      revoked: false,
      revokedReasonCode: null,
      activeViewKey: null,
      workspaceEpoch: 2,
    });
  });

  it('clears revocation when nimi:scope-change fires explicit signed-out', () => {
    let state = applyRevokedEvent(createInitialShellSessionState(), 'SOURCE_NOT_ALLOWED');
    expect(state.revoked).toBe(true);

    state = applyScopeChange(state, {
      scope: null,
      viewKey: null,
      retained: false,
      reason: 'signed-out',
    });
    expect(state).toMatchObject({
      revoked: false,
      revokedReasonCode: null,
      lastReason: 'signed-out',
      activeViewKey: null,
    });
    expect(state.workspaceEpoch).toBe(1);
  });

  it('purges private workspace on cross-account viewKey switch', () => {
    const scopeA = makeScope('account-a-view');
    let state = applyScopeChange(createInitialShellSessionState(), {
      scope: scopeA,
      viewKey: 'account-a-view',
      retained: false,
      reason: 'connected',
    });
    expect(state.workspaceEpoch).toBe(0);

    const scopeB = makeScope('account-b-view');
    state = applyScopeChange(state, {
      scope: scopeB,
      viewKey: 'account-b-view',
      retained: false,
      reason: 'connected',
    });
    expect(state).toMatchObject({
      scope: scopeB,
      viewKey: 'account-b-view',
      activeViewKey: 'account-b-view',
      revoked: false,
      workspaceEpoch: 1,
    });
  });

  it('purges private workspace on manual disconnect without marking revoked', () => {
    const scopeA = makeScope('view-a');
    let state = applyScopeChange(createInitialShellSessionState(), {
      scope: scopeA,
      viewKey: 'view-a',
      retained: false,
      reason: 'connected',
    });

    state = applyScopeChange(state, {
      scope: null,
      viewKey: null,
      retained: false,
      reason: 'manual-disconnect',
    });
    expect(state).toMatchObject({
      scope: null,
      viewKey: null,
      retained: false,
      lastReason: 'manual-disconnect',
      revoked: false,
      activeViewKey: null,
      workspaceEpoch: 1,
    });
  });

  it('honors revocation on late mount and signed-out events until the snapshot clears', () => {
    const snapshot = { ...signedOutSnapshot('signed-out'), revoked: true };
    const state = createInitialShellSessionState(snapshot);
    expect(state.revoked).toBe(true);
    expect(applySnapshotChange(state, snapshot).revoked).toBe(true);
    expect(applyScopeChange(state, {
      scope: null, viewKey: null, reason: 'signed-out', retained: false,
    }, { snapshot }).revoked).toBe(true);
    expect(applySnapshotChange(state, signedOutSnapshot()).revoked).toBe(false);
  });

  it('detects revoked state from initial snapshot with revocation reason code', () => {
    const state = createInitialShellSessionState({
      identity: { status: 'signed-in', user: null, viewKey: 'id-1', signal: new AbortController().signal },
      runtime: { status: 'unavailable' },
      busy: 'none',
      issue: { area: 'runtime', message: 'Paused', reasonCode: 'RUNTIME_CLIENT_SOURCE_PAUSED' },
      pendingRevocation: false,
      revoked: true,
      view: null,
      webView: null,
    });
    expect(state).toMatchObject({
      revoked: true,
      revokedReasonCode: 'RUNTIME_CLIENT_SOURCE_PAUSED',
      activeViewKey: null,
    });
  });
});
