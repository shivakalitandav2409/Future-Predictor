import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, RotateCcw, Sparkles, X } from 'lucide-react';
import { BRAND_CONFIG } from '@shared/brand';
import { useBirth } from '../lib/birthContext';
import { Badge, Button } from './ui/Primitives';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/kundli', label: 'Kundli' },
  { to: '/ai-astrologer', label: 'AI Astrologer' },
  { to: '/horoscope', label: 'Horoscope' },
  { to: '/panchang', label: 'Panchang' },
  { to: '/matching', label: 'Matching' },
  { to: '/tools', label: 'Tools' },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile, clearAllData } = useBirth();

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden">
      {/* Lightweight CSS starfield */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-45" aria-hidden="true">
        <span className="animate-twinkle absolute left-[12%] top-[18%] h-1 w-1 rounded-full bg-gold-300" />
        <span className="animate-twinkle absolute left-[28%] top-[42%] h-1.5 w-1.5 rounded-full bg-indigo-300" style={{ animationDelay: '1.1s' }} />
        <span className="animate-twinkle absolute left-[68%] top-[22%] h-1 w-1 rounded-full bg-gold-300" style={{ animationDelay: '2.2s' }} />
        <span className="animate-twinkle absolute left-[82%] top-[55%] h-1.5 w-1.5 rounded-full bg-purple-300" style={{ animationDelay: '0.7s' }} />
        <span className="animate-twinkle absolute left-[45%] top-[78%] h-1 w-1 rounded-full bg-gold-400" style={{ animationDelay: '1.8s' }} />
      </div>

      <header className="sticky top-0 z-40 border-b border-gold-500/15 bg-[#050816]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 focus:outline-none focus:ring-2 focus:ring-gold-400 rounded-lg">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-500/40 bg-gold-500/10 text-gold-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-display text-2xl font-bold tracking-wide gold-gradient-text">
              {BRAND_CONFIG.name}
            </span>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive ? 'text-gold-300' : 'text-slate-300 hover:text-gold-300'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            {profile ? (
              <div className="flex items-center gap-2">
                <Badge tone="gold">{profile.fullName || profile.birthDate}</Badge>
                <Button size="sm" variant="ghost" onClick={clearAllData} title="Clear current birth data">
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Data
                </Button>
              </div>
            ) : (
              <Link to="/kundli">
                <Button size="sm">Generate Kundli</Button>
              </Link>
            )}
          </div>

          <button
            className="rounded-lg p-2 text-slate-300 hover:bg-white/5 lg:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-gold-500/15 bg-cosmic-900 px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-2">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/5"
                >
                  {item.label}
                </Link>
              ))}
              {profile && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-2"
                  onClick={() => {
                    clearAllData();
                    setMobileOpen(false);
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset My Data
                </Button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10 flex-1">
        <Outlet />
      </main>

      <footer className="relative z-10 border-t border-gold-500/15 bg-[#040611] py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="font-display text-2xl font-bold gold-gradient-text">{BRAND_CONFIG.name}</div>
            <p className="mt-2 text-sm text-slate-400">{BRAND_CONFIG.tagline}</p>
            <p className="mt-3 text-xs text-slate-500">{BRAND_CONFIG.legal.disclaimerShort}</p>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gold-300">Core Readings</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link to="/kundli" className="hover:text-gold-300">Free Kundli</Link></li>
              <li><Link to="/ai-astrologer" className="hover:text-gold-300">AI Astrologer</Link></li>
              <li><Link to="/matching" className="hover:text-gold-300">Kundli Matching</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gold-300">Daily Wisdom</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link to="/horoscope" className="hover:text-gold-300">Horoscopes</Link></li>
              <li><Link to="/panchang" className="hover:text-gold-300">Today's Panchang</Link></li>
              <li><Link to="/tools" className="hover:text-gold-300">Astrology Tools</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gold-300">Privacy & Ethics</h4>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              100% free with no login required. Birth details are calculated in your browser and kept in session memory
              only unless you opt in to remember on this device.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
