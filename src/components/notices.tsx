import { TriangleAlertIcon } from 'lucide-react';
import { createElement } from 'react';
import { shortMessage, type Failure } from '@/lib/failure';
import { DECIDE_SLOT_ID } from '@/lib/nimi-decide';
import { engineLabel, type LaneFailure, type SourceProgress } from '@/lib/progress';
import { KEY_UNREADABLE, NOT_CONFIGURED } from '@/lib/search-protocol';
import { sourceById } from '@/lib/sources';

type SearchSetup = {
  onConfigure?: () => void;
  keySaved?: boolean;
};

export function needsSearchSetup(code: string) {
  return code === NOT_CONFIGURED || code === KEY_UNREADABLE || code === 'SEARCH1API_HTTP_401';
}

function SearchSetupNotice({ code, onConfigure, keySaved }: { code: string } & SearchSetup) {
  if (keySaved) return <span>Key saved on this PC. Select Search again to run this query.</span>;
  const reason = code === NOT_CONFIGURED
    ? 'Search1API key is not configured.'
    : code === KEY_UNREADABLE
      ? 'The saved Search1API key could not be read.'
      : 'Search1API rejected the saved key.';
  return (
    <span>
      {reason}{' '}
      {onConfigure ? (
        <button className="text-link underline" type="button" onClick={onConfigure}>
          Open search settings
        </button>
      ) : 'Open Search settings in Jev Search on your PC to add or replace it, then search again here.'}
    </span>
  );
}

export function SearchErrorNotice({ error, ...setup }: { error: Failure } & SearchSetup) {
  if (needsSearchSetup(error.code)) return <SearchSetupNotice code={error.code} {...setup} />;
  const modelError = /^ai[-_](config|local[-_]configuration|model)[-_]/i.test(error.code);
  return (
    <>
      <p className="font-medium">Search failed</p>
      <p className="mt-1 text-muted-foreground wrap-anywhere">{error.message || error.code}</p>
      {modelError && (
        <div className="mt-3">{createElement('nimi-model-pill', { 'slot-id': DECIDE_SLOT_ID })}</div>
      )}
    </>
  );
}

function failureList(failures: LaneFailure[]): string {
  return failures.map((f) => `${engineLabel(f)}: ${shortMessage(f.message, 140).replace(/[.]$/, '')}`).join('; ');
}

/**
 * Sources that did not fully answer, said once and kept visible while the
 * results they did return stay on the page. A source that failed outright is
 * never presented as having found nothing.
 */
export function SourceNotices({ progress, ...setup }: { progress: SourceProgress[] } & SearchSetup) {
  const troubled = progress.filter((p) => p.status === 'failed' || p.status === 'partial');
  if (troubled.length === 0) return null;

  const failures = troubled.flatMap((p) => p.failures);
  const firstCode = failures[0]?.code;
  const keyIssue = firstCode && needsSearchSetup(firstCode) && failures.every((f) => f.code === firstCode);
  const outOfCredit = failures.length > 0 && failures.every((f) => f.code === 'SEARCH1API_HTTP_402');
  if (keyIssue || outOfCredit) {
    return (
      <p className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm" role="status">
        <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
        {keyIssue ? <SearchSetupNotice code={firstCode} {...setup} /> : (
          <span>The Search1API account has insufficient credit. Check the balance with Search1API, then select Search again.</span>
        )}
      </p>
    );
  }

  return (
    <ul aria-label="Sources with failed searches" className="mt-3 flex flex-col gap-1.5 text-sm" role="status">
      {troubled.map((p) => {
        const label = sourceById(p.id).label;
        const others = p.lanes - p.failures.length === 1 ? 'search' : 'searches';
        return (
          <li className="flex items-start gap-2 text-muted-foreground" key={p.id}>
            <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="min-w-0 wrap-anywhere">
              {p.status === 'failed' ? (
                <>
                  <span className="text-foreground">{label} didn't answer</span>: {failureList(p.failures)}.
                </>
              ) : (
                <>
                  <span className="text-foreground">{label} answered in part</span>: {failureList(p.failures)}.{' '}
                  {p.found > 0 ? `Results from its other ${others} are shown.` : `Its other ${others} found nothing.`}
                </>
              )}
              <details className="mt-1 text-xs">
                <summary className="cursor-pointer">Technical details</summary>
                {p.failures.map(failure => <code className="block" key={failure.engine}>{failure.code}</code>)}
              </details>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
