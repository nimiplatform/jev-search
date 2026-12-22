import { requireNimiRuntime } from '@nimiplatform/app-shell';
import { ArrowUpIcon, SearchIcon } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { useLayoutEffect, useRef, useState } from 'react';
import { DECIDE_SLOT_ID } from '@/lib/nimi-decide';
import { cn } from '@/lib/utils';

/** Newlines never reach the URL: a pasted or wrapped request is one line of words. */
function oneLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

const supportsFieldSizing = () => typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content');

/**
 * A pill that opens. At rest it is one line, like any search box, with a
 * fade where a long request runs past the edge. Focused, the request wraps
 * and the box grows so the whole question can be read and edited; it folds
 * back on blur. Enter submits.
 */
export function SearchBox({
  initial = '',
  compact = false,
  autoFocus = false,
}: {
  initial?: string;
  compact?: boolean;
  autoFocus?: boolean;
}) {
  const [value, setValue] = useState(initial);
  const [expanded, setExpanded] = useState(false);
  const [clipped, setClipped] = useState(false);
  const [checking, setChecking] = useState(false);
  const navigate = useNavigate();
  const field = useRef<HTMLTextAreaElement>(null);
  const submitting = useRef(false);

  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    // Browsers without `field-sizing: content` get the same growth from JS.
    if (!supportsFieldSizing()) {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }
    if (!expanded) {
      el.scrollLeft = 0;
      setClipped(el.scrollWidth > el.clientWidth);
    }
  }, [value, expanded]);

  const submit = async (form: HTMLFormElement | null) => {
    const q = oneLine(value);
    if (!q || submitting.current) return;
    submitting.current = true;
    setChecking(true);
    try {
      const guard = await requireNimiRuntime({ feature: 'Web search', action: 'ai', slotId: DECIDE_SLOT_ID });
      if (!guard.ok) return;
      form?.querySelector('textarea')?.blur();
      // A new request resets explicit filters so the judge decides again.
      navigate({ to: '/search', search: { q }, viewTransition: true });
    } finally {
      submitting.current = false;
      setChecking(false);
    }
  };

  return (
    <form
      className="vt-searchbox relative"
      onSubmit={(event) => {
        event.preventDefault();
        void submit(event.currentTarget);
      }}
      role="search"
    >
      {/* The pill is this wrapper, so the text fade below never touches the border. */}
      <div className="rounded-3xl border border-input shadow-sm transition-[color,box-shadow] has-focus-visible:border-ring has-focus-visible:shadow-md has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 dark:bg-input/30">
        <SearchIcon
          aria-hidden
          className={cn('pointer-events-none absolute left-4 text-muted-foreground', compact ? 'top-3 size-4' : 'top-3.5 size-5')}
        />
        <textarea
          aria-label="Search"
          autoComplete="off"
          autoFocus={autoFocus}
          className={cn(
            'block w-full min-w-0 resize-none overflow-hidden bg-transparent pl-11 pr-14 leading-6 outline-none placeholder:text-muted-foreground',
            compact ? 'py-2 text-base md:text-sm' : 'py-3 text-base',
            !expanded && clipped && '[mask-image:linear-gradient(to_right,black_calc(100%-3.5rem),transparent_calc(100%-1rem))]'
          )}
          enterKeyHint="search"
          maxLength={300}
          name="q"
          onBlur={() => setExpanded(false)}
          onChange={(event) => setValue(event.target.value)}
          onFocus={() => setExpanded(true)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void submit(event.currentTarget.form);
            }
          }}
          placeholder="Ask the web any way you like"
          ref={field}
          rows={1}
          style={{ fieldSizing: 'content' } as React.CSSProperties}
          value={value}
          wrap={expanded ? 'soft' : 'off'}
        />
        <button type="submit" aria-label="Search" disabled={checking || !value.trim()}
          className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-35">
          <ArrowUpIcon aria-hidden className="size-4" />
        </button>
      </div>
    </form>
  );
}
