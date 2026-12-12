import { useState, type FormEvent } from 'react';
import { Lock, User as UserIcon } from 'lucide-react';
import { login } from '../services/authService';
import type { User } from '../types/clinic';

function LaurelBranch({ mirrored = false }: { mirrored?: boolean }) {
  return (
    <span
      className={mirrored ? 'login-laurel login-laurel-mirrored' : 'login-laurel'}
      aria-hidden="true"
    >
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPasswordHelp, setShowPasswordHelp] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password, rememberMe);
      if (!user) {
        setError('Invalid username or password. Please try again.');
        return;
      }
      onLoginSuccess(user);
    } catch {
      setError('Unable to sign in. Please check that browser storage is enabled and try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-shell">
      <div className="login-layout">
        <header className="login-brand">
          <h1>Shifa Clinic</h1>
          <p className="login-tagline">Healthcare &amp; Wellness</p>
          <div className="login-anniversary">
            <LaurelBranch />
            <span className="login-ribbon">
              <span aria-hidden="true">★</span>
              40 Years of Service
              <span aria-hidden="true">★</span>
            </span>
            <LaurelBranch mirrored />
          </div>
        </header>

        <section className="login-card" aria-labelledby="login-title">
          <div className="login-intro">
            <h2 id="login-title">Welcome Back</h2>
            <p>Please sign in to your clinic account</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="form-field">
              <label htmlFor="login-username">Username</label>
              <div className="input-icon-wrap">
                <UserIcon size={16} className="field-icon" aria-hidden="true" />
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Enter username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-field">
              <div className="login-field-header">
                <label htmlFor="login-password">Password</label>
                <button
                  type="button"
                  className="login-password-help"
                  aria-expanded={showPasswordHelp}
                  aria-controls="login-password-help"
                  onClick={() => setShowPasswordHelp(!showPasswordHelp)}
                >
                  Forgot password?
                </button>
              </div>
              <div className="input-icon-wrap">
                <Lock size={16} className="field-icon" aria-hidden="true" />
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
              <p id="login-password-help" className="login-help-text" hidden={!showPasswordHelp}>
                Contact your clinic administrator for help resetting your password.
              </p>
            </div>

            {error && <p className="error-banner" role="alert">{error}</p>}

            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign In'}
            </button>

            <label className="checkbox-row login-remember">
              <input
                type="checkbox"
                name="rememberMe"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
              />
              Remember me
            </label>
          </form>

          <p className="login-staff-notice">Authorized Clinic Staff Access Only</p>
        </section>
      </div>
    </main>
  );
}
