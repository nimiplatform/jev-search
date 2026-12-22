import { requireNimiRuntime } from '@nimiplatform/app-shell';
import { KeyRoundIcon } from 'lucide-react';
import { Popover } from 'radix-ui';
import { useEffect, useId, useRef, useState } from 'react';
import { describeFailure } from '@/lib/failure';
import { useNimiShell } from '@/lib/nimi-shell-context';
import { useSearchTransport } from '@/lib/transport-context';

type KeyStatus = 'checking' | 'configured' | 'missing' | 'unavailable';

const STATUS_TEXT: Record<KeyStatus, string> = {
  checking: 'Checking…',
  configured: 'A key is saved on your PC.',
  missing: 'No key is configured yet. Searches need one.',
  unavailable: 'Search is not ready.',
};

/**
 * The Search1API key, entered once. The key goes to the desktop host, which
 * stores it privately; the page only ever learns whether one is configured,
 * and forgets what was typed as soon as it is saved.
 */
type SettingsProps = {
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSaved?: () => void;
};

export function SettingsButton({ disabled, open, onOpenChange, onSaved }: SettingsProps) {
  const { snapshot, lifecycle } = useNimiShell();
  const connected = snapshot.runtime.status === 'connected' && !lifecycle.revoked && !snapshot.pendingRevocation;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const checking = useRef(false);
  const isControlled = open !== undefined;
  const rawOpen = isControlled ? open : uncontrolledOpen;
  const effectiveOpen = Boolean(rawOpen && connected);

  const setOpenState = (next: boolean) => {
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setOpenState(false);
      return;
    }
    if (connected) {
      setOpenState(true);
      return;
    }
    if (checking.current) return;
    checking.current = true;
    void requireNimiRuntime({ feature: 'Search settings', action: 'storage' })
      .then((guard) => {
        if (guard.ok) setOpenState(true);
      })
      .finally(() => {
        checking.current = false;
      });
  };

  return (
    <Popover.Root onOpenChange={handleOpenChange} open={effectiveOpen}>
      <Popover.Trigger asChild>
        <button
          aria-label="Search settings"
          disabled={disabled}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          title="Search settings"
          type="button"
        >
          <KeyRoundIcon aria-hidden className="size-5" />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          className="z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border bg-popover p-4 text-sm text-popover-foreground shadow-lg outline-none"
          collisionPadding={16}
          sideOffset={8}
        >
          <SearchKeyForm onSaved={onSaved} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

// The popover owns the draft. Dismissing it discards any unsaved credential.
function SearchKeyForm({ onSaved }: Pick<SettingsProps, 'onSaved'>) {
  const transport = useSearchTransport();
  const [status, setStatus] = useState<KeyStatus>('checking');
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fieldId = useId();

  useEffect(() => {
    setNotice(null);
    if (!transport) {
      setStatus('unavailable');
      return;
    }
    let current = true;
    setStatus('checking');
    transport.status().then(
      (result) => current && setStatus(result.search1apiConfigured ? 'configured' : 'missing'),
      (error: unknown) => {
        if (!current) return;
        setStatus('unavailable');
        setNotice(describeFailure(error).message || null);
      }
    );
    return () => {
      current = false;
    };
  }, [transport]);

  const save = async () => {
    if (!transport?.setKey || !draft.trim() || saving || status === 'checking') return;
    setSaving(true);
    setNotice(null);
    try {
      const result = await transport.setKey(draft);
      setStatus(result.search1apiConfigured ? 'configured' : 'missing');
      if (result.search1apiConfigured) {
        setNotice('Saved on this PC. Search again when you’re ready.');
        onSaved?.();
      }
    } catch (error) {
      const failure = describeFailure(error);
      setNotice(`Could not save the key: ${failure.message || failure.code}`);
    } finally {
      setDraft('');
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <label className="font-medium" htmlFor={fieldId}>
        Search1API key
      </label>
      <p aria-live="polite" className="mt-1 text-muted-foreground">
        {STATUS_TEXT[status]}
      </p>
      {transport?.setKey ? <div className="mt-3 flex items-center gap-2">
        <input
          autoComplete="off"
          className="h-9 min-w-0 flex-1 rounded-full border border-input bg-transparent px-3 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
          disabled={!transport || saving}
          id={fieldId}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={status === 'configured' ? 'Replace the key' : 'Paste your key'}
          spellCheck={false}
          type="password"
          value={draft}
        />
        <button
          className="h-9 shrink-0 rounded-full bg-primary px-4 font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          disabled={status === 'checking' || saving || !draft.trim()}
          type="submit"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div> : <p className="mt-3 text-muted-foreground">To add or change the key, open Jev Search on your PC. Keep that App open while searching here.</p>}
      {notice && <p className="mt-2 text-muted-foreground" role="status">{notice}</p>}
      <p className="mt-3 text-xs text-muted-foreground">
        Search1API receives the search terms and may charge for searches. Get a key at{' '}
        <a className="text-link underline" href="https://s1.dev" rel="noreferrer" target="_blank">
          s1.dev
        </a>
        . Relevance and source choices are judged by the AI configured in Nimi.
      </p>
    </form>
  );
}
