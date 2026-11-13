import { useCallback, useEffect, useState } from 'react';
import type { NimiAIConfigSnapshot } from '@nimiplatform/sdk/ai';
import { ModelConfigAIConfigSurface, type ModelConfigOverwrite } from '@nimiplatform/kit/features/model-config';
import { Button, OverlayShell } from '@nimiplatform/kit/ui';
import { useNimiAppSession, type NimiAppScope } from '@nimiplatform/kit/auth/app';
import { describeFailure } from '../lib/failure';

export function AISettings() {
  const { snapshot } = useNimiAppSession();
  return snapshot.runtime.status === 'connected'
    ? <ConnectedAISettings key={snapshot.runtime.scope.viewKey} scope={snapshot.runtime.scope} />
    : <Button size="sm" tone="secondary" disabled>AI settings</Button>;
}
function ConnectedAISettings({ scope }: { scope: NimiAppScope }) {
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<NimiAIConfigSnapshot>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    setLoading(true); setError(null);
    try { scope.signal.throwIfAborted(); const next = await scope.client.aiConfig.get(); scope.signal.throwIfAborted(); setSnapshot(next); }
    catch (cause) { if (!scope.signal.aborted) setError(describeFailure(cause).message); }
    finally { if (!scope.signal.aborted) setLoading(false); }
  }, [scope]);
  useEffect(() => { if (open) void refresh(); }, [open, refresh]);
  const overwrite = useCallback<ModelConfigOverwrite>(async input => {
    scope.signal.throwIfAborted(); const result = await scope.client.aiConfig.overwrite(input);
    scope.signal.throwIfAborted(); await refresh(); return result;
  }, [scope, refresh]);
  return <>
    <Button size="sm" tone="secondary" onClick={() => setOpen(true)}>AI settings</Button>
    <OverlayShell open={open} onClose={() => setOpen(false)} kind="dialog" size="md" title="Search judgments"
      footer={<Button tone="secondary" onClick={() => setOpen(false)}>Close</Button>}>
      <ModelConfigAIConfigSurface context={{ owner: 'app-ai-config', appId: 'io.github.nimiplatform.jev-search' }} capabilityContracts={['text.decide']}
        capabilities={snapshot ? snapshot.config?.capabilities ?? null : undefined} revision={snapshot?.revision} effectiveSelections={snapshot?.effectiveSelections}
        listOptions={query => scope.client.aiConfig.listOptions(query)} loading={loading} loadError={error} onRetry={() => void refresh()} onOverwrite={overwrite}
        formatError={cause => ({ message: describeFailure(cause).message, technicalDetail: describeFailure(cause).code })} />
    </OverlayShell>
  </>;
}
