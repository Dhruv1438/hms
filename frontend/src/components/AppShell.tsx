import type { ReactNode } from 'react';
import type { SessionUser } from '../api/types';

type Props = { user: SessionUser; onSignOut: () => Promise<void>; children: ReactNode };

export function AppShell({ user, onSignOut, children }: Props) {
  return (
    <>
      <header className="shell-header">
        <strong>Housekeeping · {user.role}</strong>
        <span>
          <span className="muted">{user.username} </span>
          <button className="btn secondary" onClick={() => { void onSignOut(); }}>Sign out</button>
        </span>
      </header>
      <main className="shell-main">{children}</main>
    </>
  );
}
