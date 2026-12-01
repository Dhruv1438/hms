import { useState } from 'react';
import type { FormEvent } from 'react';

type Props = { onSignIn: (input: { username: string; password: string }) => Promise<void> };

export function LoginPage({ onSignIn }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSignIn({ username, password });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={(e) => { void handleSubmit(e); }}>
        <div className="login-brand">
          <span className="brand-mark" aria-hidden="true">H</span>
          <h1>Housekeeping Management</h1>
          <span className="muted">Sign in with your staff account</span>
        </div>
        {error !== null && <div className="error-box" role="alert">{error}</div>}
        <div className="field">
          <label htmlFor="username">Username</label>
          <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="password-wrap">
            <input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            <button type="button" className="password-toggle" onClick={() => setShowPassword((v) => !v)}>{showPassword ? 'Hide' : 'Show'}</button>
          </div>
        </div>
        <button className="btn block" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
        <p className="login-help muted">Need an account? Ask your supervisor.</p>
      </form>
    </div>
  );
}
