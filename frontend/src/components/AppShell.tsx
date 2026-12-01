import type { ReactNode } from 'react';
import type { SessionUser } from '../api/types';

type Props = { user: SessionUser; onSignOut: () => Promise<void>; children: ReactNode };

export function AppShell({ user, onSignOut, children }: Props) {
  return (
    <>
      <header className="shell-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">H</span>
          <span>Housekeeping</span>
        </div>
        <div className="user-box">
          <span><span className="role-chip">{user.role}</span> <span className="user-name">{user.fullName}</span></span>
          <button className="btn secondary compact" onClick={() => { void onSignOut(); }}>Sign out</button>
        </div>
      </header>
      <main className="shell-main">{children}</main>
    </>
  );
}
