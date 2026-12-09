import React from 'react';
import { Loader2, Sparkles } from 'lucide-react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-gold-400/60 disabled:opacity-50 disabled:cursor-not-allowed';
  const variants = {
    primary: 'gold-btn shadow-lg shadow-gold-500/10',
    secondary: 'bg-cosmic-700 hover:bg-cosmic-600 text-slate-100 border border-gold-500/25',
    ghost: 'hover:bg-white/5 text-slate-300 hover:text-gold-300',
    danger: 'bg-rose-600/90 hover:bg-rose-500 text-white',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Card({
  className = '',
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={`glass-card rounded-2xl p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function Badge({
  tone = 'gold',
  children,
  className = '',
}: {
  tone?: 'gold' | 'emerald' | 'sky' | 'rose' | 'slate';
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    gold: 'bg-gold-500/15 text-gold-300 border-gold-500/30',
    emerald: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    sky: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    rose: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    slate: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Input({
  label,
  error,
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-xs font-medium uppercase tracking-wider text-slate-300">{label}</span>}
      <input
        className={`w-full rounded-xl border border-slate-700/80 bg-cosmic-950/70 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500 ${className}`}
        {...props}
      />
      {error && <span className="block text-xs text-rose-400">{error}</span>}
    </label>
  );
}

export function LoadingSpinner({ label = 'Calculating celestial state...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-400">
      <Loader2 className="h-7 w-7 animate-spin text-gold-400" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass-card flex flex-col items-center justify-center rounded-2xl p-10 text-center">
      <Sparkles className="mb-3 h-8 w-8 text-gold-400/80" />
      <h3 className="text-xl font-semibold text-slate-100">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
