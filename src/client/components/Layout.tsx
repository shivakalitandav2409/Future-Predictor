import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Calendar,
  Compass,
  CreditCard,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  MoonStar,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '@shared/brand';
import { useAuth } from '../lib/auth';
import { Badge, Button } from './ui/Primitives';

export function PublicLayout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/ai-astrologer', label: 'AI Astrologer' },
    { to: '/kundli', label: 'Kundli' },
    { to: '/horoscope', label: 'Horoscope' },
    { to: '/panchang', label: 'Panchang' },
    { to: '/astrologers', label: 'Astrologers' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/blog', label: 'Learn' },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-gold-500/15 bg-cosmic-950/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold-500/40 bg-gold-500/10 text-gold-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-2xl font-bold tracking-wide gold-gradient-text">
                {BRAND_CONFIG.name}
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive ? 'text-gold-400' : 'text-slate-300 hover:text-gold-300'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            {user ? (
              <>
                <Link to="/dashboard">
                  <Button size="sm">Dashboard</Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={() => logout()}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Log In
                  </Button>
                </Link>
                <Link to="/signup">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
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
            <div className="flex flex-col gap-3">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/5"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 flex gap-2 border-t border-slate-800 pt-3">
                {user ? (
                  <Link to="/dashboard" className="w-full" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full" size="sm">
                      Open Dashboard
                    </Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                      <Button variant="secondary" className="w-full" size="sm">
                        Log In
                      </Button>
                    </Link>
                    <Link to="/signup" className="flex-1" onClick={() => setMobileOpen(false)}>
                      <Button className="w-full" size="sm">
                        Sign Up
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-gold-500/15 bg-cosmic-950 py-12">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="font-display text-2xl font-bold gold-gradient-text">{BRAND_CONFIG.name}</div>
            <p className="mt-2 text-sm text-slate-400">{BRAND_CONFIG.tagline}</p>
            <p className="mt-3 text-xs text-slate-500">{BRAND_CONFIG.legal.disclaimerShort}</p>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gold-300">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link to="/features" className="hover:text-gold-300">Features</Link></li>
              <li><Link to="/ai-astrologer" className="hover:text-gold-300">AI Astrologer</Link></li>
              <li><Link to="/kundli" className="hover:text-gold-300">Kundli Generator</Link></li>
              <li><Link to="/astrologers" className="hover:text-gold-300">Consult Astrologers</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gold-300">Resources</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link to="/horoscope" className="hover:text-gold-300">Horoscopes</Link></li>
              <li><Link to="/panchang" className="hover:text-gold-300">Daily Panchang</Link></li>
              <li><Link to="/blog" className="hover:text-gold-300">Learning Centre</Link></li>
              <li><Link to="/faq" className="hover:text-gold-300">FAQ</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gold-300">Company & Legal</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-400">
              <li><Link to="/about" className="hover:text-gold-300">About</Link></li>
              <li><Link to="/contact" className="hover:text-gold-300">Contact</Link></li>
              <li><Link to="/privacy" className="hover:text-gold-300">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-gold-300">Terms & Conditions</Link></li>
              <li><Link to="/disclaimer" className="hover:text-gold-300">Astrology Disclaimer</Link></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function DashboardLayout() {
  const { user, walletBalanceInr, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const links = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/dashboard/birth-profile', label: 'Birth Profiles', icon: User },
    { to: '/dashboard/kundli', label: 'My Kundli & Charts', icon: Compass },
    { to: '/dashboard/ai-astrologer', label: 'AI Astrologer', icon: MessageSquareText },
    { to: '/dashboard/dasha', label: 'Vimshottari Dasha', icon: MoonStar },
    { to: '/dashboard/transits', label: 'Transit Analysis', icon: Sun },
    { to: '/dashboard/compatibility', label: 'Guna Milan Match', icon: HeartHandshake },
    { to: '/dashboard/horoscope', label: 'Horoscopes', icon: Sparkles },
    { to: '/dashboard/panchang', label: 'Panchang', icon: Calendar },
    { to: '/dashboard/reports', label: 'Saved Reports', icon: BookOpen },
    { to: '/dashboard/bookings', label: 'Consultations', icon: Users },
    { to: '/dashboard/wallet', label: 'Wallet & Ledger', icon: Wallet },
    { to: '/dashboard/subscription', label: 'Subscription', icon: CreditCard },
    { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
    { to: '/dashboard/settings', label: 'Account & Privacy', icon: Settings },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen bg-cosmic-900">
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transform border-r border-gold-500/15 bg-cosmic-950/95 backdrop-blur-xl transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-gold-500/15 px-5 py-4">
          <Link to="/" className="font-display text-2xl font-bold gold-gradient-text">
            {BRAND_CONFIG.name}
          </Link>
          <button className="lg:hidden text-slate-400" onClick={() => setSidebarOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex h-[calc(100vh-65px)] flex-col justify-between overflow-y-auto p-3">
          <nav className="space-y-1">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-gold-500/15 text-gold-300 border border-gold-500/30'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}

            {(user?.role === 'astrologer' || user?.role === 'admin' || user?.role === 'super_admin') && (
              <NavLink
                to="/astrologer/portal"
                onClick={() => setSidebarOpen(false)}
                className="mt-3 flex items-center gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-sm font-medium text-sky-300"
              >
                <Users className="h-4 w-4" />
                <span>Astrologer Portal</span>
              </NavLink>
            )}

            {(user?.role === 'admin' || user?.role === 'super_admin') && (
              <NavLink
                to="/admin"
                onClick={() => setSidebarOpen(false)}
                className="mt-2 flex items-center gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-300"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Console</span>
              </NavLink>
            )}
          </nav>

          <div className="mt-4 border-t border-slate-800 pt-3">
            <div className="mb-2 px-3 text-xs text-slate-400">
              Signed in as <span className="font-semibold text-slate-200">{user?.fullName}</span>
            </div>
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-300 hover:bg-rose-500/10"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gold-500/15 bg-cosmic-950/80 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/5 lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-slate-300">
              {user?.emailVerified ? (
                <Badge tone="emerald">Verified Account</Badge>
              ) : (
                <Link to="/verify-email">
                  <Badge tone="rose">Verify Email</Badge>
                </Link>
              )}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/dashboard/wallet"
              className="flex items-center gap-1.5 rounded-xl border border-gold-500/30 bg-gold-500/10 px-3 py-1.5 text-xs font-semibold text-gold-300"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>₹{walletBalanceInr}</span>
            </Link>
            <Link to="/astrologers">
              <Button size="sm" variant="secondary">
                Find Astrologer
              </Button>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
