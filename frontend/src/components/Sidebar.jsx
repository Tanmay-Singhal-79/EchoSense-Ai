import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Radio, Mic, Camera, Layers,
  History, Info, Activity,
} from 'lucide-react';

const links = [
  { to: '/',            icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/live',        icon: Radio,           label: 'Live Detection' },
  { to: '/audio',       icon: Mic,             label: 'Audio Analysis' },
  { to: '/face',        icon: Camera,          label: 'Facial Analysis' },
  { to: '/multimodal',  icon: Layers,          label: 'Multimodal' },
  { to: '/history',     icon: History,         label: 'History' },
  { to: '/about',       icon: Info,            label: 'About' },
];

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-dark-800/90 backdrop-blur-xl border-r border-dark-500/30 z-50 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-dark-500/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6c63ff] to-[#00d4ff] flex items-center justify-center">
            <Activity size={22} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold bg-gradient-to-r from-white to-[#a5a3d0] bg-clip-text text-transparent">
              EchoSense AI
            </h1>
            <p className="text-[0.65rem] text-[#9ca0bf] tracking-wider uppercase">
              Emotion Recognition
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
          >
            <Icon size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-dark-500/30">
        <div className="flex items-center gap-2 text-xs text-[#9ca0bf]">
          <div className="pulse-dot" />
          <span>System Online</span>
        </div>
      </div>
    </aside>
  );
}
