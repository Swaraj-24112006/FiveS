import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { AuthUser, setSession } from '../lib/auth';
import { Button, Card } from '../ui';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/auth/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        access?: string;
        refresh?: string;
        user?: AuthUser;
        detail?: string;
      };
      if (!res.ok || !data.access) {
        setError(data.detail || 'Invalid username or password.');
        return;
      }
      setSession({ access: data.access, refresh: data.refresh, user: data.user });
      navigate('/five-s', { replace: true });
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}
    >
      <div className="w-full max-w-md">
        <Card>
          <div className="p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded flex items-center justify-center"
                style={{ backgroundColor: 'var(--bg-topbar)', color: 'var(--text-on-accent)' }}
              >
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-[15px] font-bold">5S Central sign in</h1>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Sign in with your assigned 5S plant account
                </p>
              </div>
            </div>

            {error && (
              <div
                className="px-3 py-2 rounded border text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--status-danger-soft)',
                  borderColor: 'var(--status-danger)',
                  color: 'var(--status-danger)',
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full min-h-[38px] px-2.5 text-[12px] field-input"
                  autoComplete="username"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[38px] px-2.5 text-[12px] field-input"
                  autoComplete="current-password"
                  required
                />
              </div>

              <Button type="submit" disabled={submitting} className="w-full min-h-[40px]">
                <Lock className="w-4 h-4" />
                {submitting ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
};
