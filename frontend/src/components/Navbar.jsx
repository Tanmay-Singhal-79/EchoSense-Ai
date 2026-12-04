import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity, Radio, Mic, Camera, Layers, Database, Info, LogOut, Menu, X,
} from 'lucide-react';
import { useAuth } from '../contexts/useAuth';

const navItems = [
  { to: '/', label: 'Dashboard', icon: <Activity size={15} /> },
  { to: '/live', label: 'Live Analytics', icon: <Radio size={15} /> },
  { to: '/audio', label: 'Speech Model', icon: <Mic size={15} /> },
  { to: '/face', label: 'Face Vision', icon: <Camera size={15} /> },
  { to: '/multimodal', label: 'Multimodal', icon: <Layers size={15} /> },
  { to: '/history', label: 'History', icon: <Database size={15} /> },
  { to: '/about', label: 'System Spec', icon: <Info size={15} /> },
];

export function Navbar({ engineOnline = true }) {
  const { user, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSignOut = async () => {
    setSignOutError('');
    try {
      await signOut();
    } catch (error) {
      setSignOutError(error.message || 'Could not sign out.');
    }
  };

  const desktopLinkClass = ({ isActive }) =>
    `flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-all ${
      isActive
        ? 'bg-white text-black font-semibold shadow-sm'
        : 'text-[#8c909c] hover:bg-white/[0.06] hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#000000]/95 backdrop-blur-xl">
      <div className="mx-auto w-full max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="flex min-h-14 w-full min-w-0 items-center justify-between gap-2 py-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.08] text-white sm:h-9 sm:w-9">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2a4 4 0 0 0-4 4v12a4 4 0 0 0 8 0V6a4 4 0 0 0-4-4Z" />
                <path d="M16 10a6 6 0 0 1 6 6v2" />
                <path d="M8 10a6 6 0 0 0-6 6v2" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                  EchoSense AI
                </span>
                <span
                  title={engineOnline ? 'Backend Inference Engine Online' : 'Backend Engine Offline'}
                  className={`hidden shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] sm:inline-flex ${
                    engineOnline
                      ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                      : 'border-red-500/20 bg-red-500/10 text-red-400'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${engineOnline ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
                  {engineOnline ? 'ONLINE' : 'OFFLINE'}
                </span>
              </div>
              <p className="hidden truncate font-mono text-[10px] uppercase tracking-widest text-[#717686] sm:block">
                Multi-Modal Emotion Engine
              </p>
            </div>
          </div>

          <nav aria-label="Main navigation" className="hidden items-center gap-0.5 xl:flex">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className={desktopLinkClass}>
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {user && !user.isLocal && (
              <div className="flex items-center gap-2">
                <span className="hidden max-w-40 truncate text-[11px] text-[#8c909c] 2xl:block" title={user.email}>
                  {user.email}
                </span>
                <button
                  type="button"
                  className="btn-outline min-h-10 gap-1.5 px-2.5 py-2 text-xs sm:px-3"
                  onClick={handleSignOut}
                  title={signOutError || 'Sign out'}
                  aria-label="Sign out"
                >
                  <LogOut size={15} />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            )}
            <NavLink to="/live" className="btn-white hidden min-h-10 px-3 py-2 text-xs xl:inline-flex">
              <Radio size={14} className="text-black" />
              <span>Live Ingestion</span>
            </NavLink>
            <button
              type="button"
              className="btn-outline min-h-10 min-w-10 justify-center p-2 xl:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav aria-label="Mobile navigation" className="grid w-full min-w-0 grid-cols-2 gap-2 border-t border-white/10 py-3 xl:hidden">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-11 min-w-0 items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-white text-black'
                      : 'bg-white/[0.04] text-[#c4c6ce] hover:bg-white/[0.08]'
                  }`
                }
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="min-w-0 break-words">{item.label}</span>
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}

export default Navbar;
