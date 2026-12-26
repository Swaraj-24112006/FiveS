import React, { useEffect, useState } from 'react';
import { LogOut, Moon, Sun, User } from 'lucide-react';
import { getUser, logout } from '../lib/auth';
import { FiveSModule } from '../modules/five-s/FiveSModule';

export const AppShell: React.FC = () => {
  const user = getUser();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    document.body.classList.toggle('dark-mode', dark);
  }, [dark]);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}>
      <header
        className="sticky top-0 z-40 px-3 h-[42px] flex items-center justify-between gap-2 border-b"
        style={{ backgroundColor: 'var(--bg-topbar)', borderColor: 'var(--border-strong)', color: 'var(--text-on-accent)' }}
      >
        <div className="text-[14px] font-bold tracking-tight">5S Central</div>
        <div className="flex items-center gap-2">
          {user && (
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded border border-white/25 text-[11px] font-semibold">
              <User className="w-3.5 h-3.5" />
              <span>{user.display_name}</span>
              <span className="opacity-80">({user.five_s_role || 'no role'})</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="h-[28px] w-[28px] rounded border border-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={logout}
            className="h-[28px] px-2.5 rounded border border-white/25 inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </header>
      <FiveSModule />
    </div>
  );
};
