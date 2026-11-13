import { NimiAccountControl, useNimiAppSession } from '@nimiplatform/kit/auth/app';
import { Button, Popover, PopoverContent, PopoverTrigger } from '@nimiplatform/kit/ui';
import { ChevronDownIcon } from 'lucide-react';

export function AccountMenu() {
  const { snapshot } = useNimiAppSession();
  if (snapshot.identity.status !== 'signed-in') return null;
  return <Popover>
    <PopoverTrigger asChild><Button size="sm" tone="secondary" aria-label="Account and connection">
      <span className="max-w-32 truncate">{snapshot.identity.user?.displayName || 'Nimi account'}</span><ChevronDownIcon aria-hidden className="size-4" />
    </Button></PopoverTrigger>
    <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-4">
      <div className="jev-account-controls [&>div]:flex-wrap"><NimiAccountControl language="en" /></div>
    </PopoverContent>
  </Popover>;
}
