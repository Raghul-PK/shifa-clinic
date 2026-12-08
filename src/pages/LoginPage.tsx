import { useState } from 'react';
import { Lock, Stethoscope, User as UserIcon } from 'lucide-react';
import { login } from '../services/authService';
import type { User } from '../types/clinic';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password);
      if (!user) {
        setError('Invalid username or password. Please try again.');
        return;
      }
      onLoginSuccess(user);
    } finally {
      setLoading(false);
    }
  }

  function quickFill(u: string) {
    setUsername(u);
    setPassword('123');
    setError('');
  }

  return (
    <main className="login-shell">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-emblem">
            <Stethoscope size={28} strokeWidth={2.2} />
          </div>
          <h1>SHIFA CLINIC</h1>
          <p className="muted">Clinic Staff &amp; Doctor Portal</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="login-username">Username</label>
            <div className="input-icon-wrap">
              <UserIcon size={16} className="field-icon" />
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <div className="input-icon-wrap">
              <Lock size={16} className="field-icon" />
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="demo-accounts">
          <span className="demo-label">Local Test Accounts (password: 123)</span>
          <div className="demo-pills">
            <button
              type="button"
              className="demo-pill"
              onClick={() => quickFill('akka')}
            >
              Dr. Akka
            </button>
            <button
              type="button"
              className="demo-pill"
              onClick={() => quickFill('anna')}
            >
              Dr. Anna
            </button>
            <button
              type="button"
              className="demo-pill"
              onClick={() => quickFill('annaka')}
            >
              Dr. Annaka
            </button>
            <button
              type="button"
              className="demo-pill"
              onClick={() => quickFill('frontdesk')}
            >
              Front Desk
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
