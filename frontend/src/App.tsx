import { lazy, Suspense } from 'react';
import type { Role } from './api/types';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginPage } from './components/LoginPage';
import { useSession } from './hooks/useSession';

const HousekeeperPage = lazy(() => import('./pages/HousekeeperPage'));
const SupervisorPage = lazy(() => import('./pages/SupervisorPage'));
const ReceptionPage = lazy(() => import('./pages/ReceptionPage'));

function pageFor(role: Role) {
  switch (role) {
    case 'housekeeper': return <HousekeeperPage />;
    case 'supervisor': return <SupervisorPage />;
    case 'reception': return <ReceptionPage />;
  }
}

export function App() {
  const { state, signIn, signOut } = useSession();
  if (state.status === 'loading') return <p className="muted shell-main">Loading…</p>;
  if (state.status === 'anonymous') return <LoginPage onSignIn={signIn} />;
  // Role-based routing here is UX only; the server enforces every permission.
  return (
    <AppShell user={state.user} onSignOut={signOut}>
      <ErrorBoundary>
        <Suspense fallback={<p className="muted">Loading…</p>}>{pageFor(state.user.role)}</Suspense>
      </ErrorBoundary>
    </AppShell>
  );
}
