import { Link, Outlet, createRootRoute, useRouterState } from '@tanstack/react-router';
import { cn } from '@/lib/utils';

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFound,
});

function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Nothing here</h1>
      <p className="mt-2 text-muted-foreground">That page does not exist.</p>
      <Link className="mt-6 inline-block text-link underline" to="/">
        Back to search
      </Link>
    </main>
  );
}

function RootLayout() {
  const isHome = useRouterState({ select: (state) => state.location.pathname === '/' });

  return (
    <>
      <div className="flex flex-1 flex-col">
        <Outlet />
      </div>
      <footer className="text-xs text-muted-foreground">
        <div className="border-t">
          <p className={cn('mx-auto max-w-5xl px-4 py-4 leading-relaxed', isHome && 'text-center')}>
            <span className="block sm:inline">
              Judgment via Nimi
              {' · '}Search by{' '}
              <a className="text-foreground/80 hover:underline" href="https://s1.dev" rel="noreferrer" target="_blank">
                Search1API
              </a>
            </span>
            <span className="hidden sm:inline">{' · '}</span>
            <span className="block sm:inline">No generated answers</span>
          </p>
        </div>
      </footer>
    </>
  );
}
