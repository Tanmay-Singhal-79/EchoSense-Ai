import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity, Radio, Mic, Camera, Layers, Database, Info, LogOut, UserRound,
} from 'lucide-react';
import { useAuth } from '../contexts/useAuth';

export function Navbar({ engineOnline = true }) {
  const { user, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState('');

  const handleSignOut = async () => {
    setSignOutError('');
    try {
      await signOut();
    } catch (error) {
      setSignOutError(error.message || 'Could not sign out.');
    }
  };

  const navItems = [
    { to: '/', label: 'Dashboard', icon: <Activity size={14} /> },
    { to: '/live', label: 'Live Analytics', icon: <Radio size={14} /> },
    { to: '/audio', label: 'Speech Model', icon: <Mic size={14} /> },
    { to: '/face', label: 'Face Vision', icon: <Camera size={14} /> },
    { to: '/multimodal', label: 'Multimodal', icon: <Layers size={14} /> },
    { to: '/history', label: 'History DB', icon: <Database size={14} /> },
    { to: '/about', label: 'System Spec', icon: <Info size={14} /> },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#000000]/90 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-white/[0.08] border border-white/15 flex items-center justify-center text-white">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a4 4 0 0 0-4 4v12a4 4 0 0 0 8 0V6a4 4 0 0 0-4-4Z" />
                <path d="M16 10a6 6 0 0 1 6 6v2" />
                <path d="M8 10a6 6 0 0 0-6 6v2" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-base tracking-tight">
                  EchoSense AI
                </span>
                <span
                  title={engineOnline ? 'Backend Inference Engine Online' : 'Backend Engine Offline'}
                  className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono border transition-all ${
                    engineOnline
                      ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                      : 'border-red-500/20 bg-red-500/10 text-red-400'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      engineOnline ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
                    }`}
                  />
                  {engineOnline ? 'ONLINE' : 'OFFLINE'}
                </span>
              </div>
              <p className="text-[10px] text-[#717686] font-mono tracking-widest uppercase">
                Multi-Modal Emotion Engine
              </p>
            </div>
          </div>


          {/* Center Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${isActive
                    ? 'bg-white text-black font-semibold shadow-sm'
                    : 'text-[#8c909c] hover:text-white hover:bg-white/[0.06]'
                  }`
                }
              >
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Direct Ready-To-Use Action Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            {user && !user.isLocal && (
              <div className="flex items-center gap-2">
                <span className="hidden xl:block max-w-36 truncate text-[11px] text-[#8c909c]" title={user.email}>
                  {user.email}
                </span>
                <button
                  type="button"
                  className="btn-outline text-xs py-1.5 px-2.5"
                  onClick={handleSignOut}
                  title={signOutError || 'Sign out'}
                  aria-label="Sign out"
                >
                  <UserRound size={13} className="hidden sm:block" />
                  <LogOut size={13} />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            )}
            <NavLink
              to="/live"
              className="btn-white text-xs py-1.5 px-3.5"
            >
              <Radio size={13} className="text-black" />
              <span>Live Ingestion</span>
            </NavLink>
          </div>
        </div>

        {/* Mobile Subnav */}
        <div className="lg:hidden flex items-center gap-1 overflow-x-auto py-2 border-t border-white/5 scrollbar-none">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs whitespace-nowrap ${isActive
                  ? 'bg-white text-black font-semibold'
                  : 'text-[#8c909c] hover:text-white'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
