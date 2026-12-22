import { requireNimiRuntime } from '@nimiplatform/app-shell';
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { EngineStrip, type EnginePreview } from '@/components/home-demos';
import { SearchBox } from '@/components/search-box';
import { DECIDE_SLOT_ID } from '@/lib/nimi-decide';
import { APP_TITLE, useDocumentTitle } from '@/lib/use-document-title';

export const Route = createFileRoute('/')({
  component: Home,
});

interface Example extends EnginePreview {
  q: string;
}

/**
 * Three requests that look nothing alike: a phrase with a source and a time,
 * a full question with only a source, and a bare topic with neither. Together
 * they say "write it any way you like" better than a template would. The
 * sources and windows are what Jev typically chooses for them, shown on hover
 * so the engine strip below can demonstrate the choice without an API call.
 */
const EXAMPLES: Example[] = [
  { q: 'Rust async runtimes on Hacker News this month', window: '30d', sources: ['hackernews', 'google'] },
  { q: 'What do Reddit users think of the Framework laptop?', window: 'any', sources: ['reddit', 'google'] },
  { q: 'New papers on speculative decoding', window: '30d', sources: ['arxiv', 'google'] },
];

function Home() {
  const navigate = useNavigate();
  const [preview, setPreview] = useState<EnginePreview | null>(null);
  const opening = useRef(false);
  useDocumentTitle(APP_TITLE);

  const openExample = async (q: string) => {
    if (opening.current) return;
    opening.current = true;
    try {
      const guard = await requireNimiRuntime({ feature: 'Web search', action: 'ai', slotId: DECIDE_SLOT_ID });
      if (!guard.ok) return;
      navigate({ to: '/search', search: { q }, viewTransition: true });
    } finally {
      opening.current = false;
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 pb-12 pt-16 sm:py-20">
      <h1 className="vt-wordmark display text-center text-[clamp(2.75rem,6vw,4rem)] leading-none tracking-[-0.01em]">
        Jev <span className="text-primary">Search</span>
      </h1>
      <p className="mt-3 text-center text-[15px] text-muted-foreground sm:mt-4 sm:text-lg">
        Search across 12 sources and compare the original links.
      </p>
      <div className="mt-7 w-full sm:mt-8">
        <SearchBox />
      </div>
      <ul aria-label="Example searches" className="mt-4 w-full px-4 text-[15px] sm:text-sm">
        {EXAMPLES.map((example) => (
          <li key={example.q}>
            <Link
              className="inline-block min-h-11 py-2.5 text-muted-foreground hover:text-foreground hover:underline sm:min-h-10 sm:py-2"
              onBlur={() => setPreview(null)}
              onClick={(event) => {
                event.preventDefault();
                void openExample(example.q);
              }}
              onFocus={() => setPreview(example)}
              onMouseEnter={() => setPreview(example)}
              onMouseLeave={() => setPreview(null)}
              search={{ q: example.q }}
              to="/search"
              viewTransition
            >
              {example.q}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-9 sm:mt-10">
        <EngineStrip preview={preview} />
      </div>
    </main>
  );
}
