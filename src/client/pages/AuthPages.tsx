import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Button, Card, Input } from '../components/ui/Primitives';

export function SignupPage() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [error, setError] = useState('');
  const [devToken, setDevToken] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ devVerificationToken?: string }>('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password, acceptTerms }),
      });
      await refresh();
      if (res.devVerificationToken) {
        setDevToken(res.devVerificationToken);
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err?.message ?? 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <h1 className="text-3xl font-bold text-white">Create Your Account</h1>
        <p className="mt-1 text-sm text-slate-400">Save your Kundli, consult AI, and book verified astrologers.</p>

        {devToken ? (
          <div className="mt-5 space-y-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
            <p className="text-emerald-200">Account created! Verify your email to unlock full features.</p>
            <div className="break-all font-mono text-xs text-slate-300">Dev Token: {devToken}</div>
            <Link to={`/verify-email?token=${encodeURIComponent(devToken)}`}>
              <Button className="w-full" size="sm">
                Verify Email Now
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {error && <div className="rounded-xl bg-rose-500/15 p-3 text-sm text-rose-300">{error}</div>}
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Input
              label="Password (min 8 chars)"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} required />
              I accept the Terms & Privacy Policy
            </label>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Creating Account...' : 'Sign Up'}
            </Button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="text-gold-400 hover:underline">
            Log in
          </Link>
        </p>
      </Card>
    </div>
  );
}

export function LoginPage() {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      await refresh();
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.message ?? 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <h1 className="text-3xl font-bold text-white">Welcome Back</h1>
        <p className="mt-1 text-sm text-slate-400">Access your Kundli, AI Astrologer, and consultations.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          {error && <div className="rounded-xl bg-rose-500/15 p-3 text-sm text-rose-300">{error}</div>}
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <div className="text-right">
            <Link to="/forgot-password" className="text-xs text-gold-400 hover:underline">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Log In'}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-400">
          New to AstraVeda?{' '}
          <Link to="/signup" className="text-gold-400 hover:underline">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const { refresh } = useAuth();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [status, setStatus] = useState<'idle' | 'ok' | 'err'>('idle');
  const [msg, setMsg] = useState('');

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) });
      await refresh();
      setStatus('ok');
      setMsg('Email verified successfully.');
    } catch (err: any) {
      setStatus('err');
      setMsg(err?.message ?? 'Verification failed');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <h1 className="text-3xl font-bold text-white">Verify Email</h1>
        <form onSubmit={verify} className="mt-5 space-y-4">
          <Input label="Verification Token" value={token} onChange={(e) => setToken(e.target.value)} required />
          <Button type="submit" className="w-full">
            Verify Email
          </Button>
          {msg && (
            <div className={`text-sm ${status === 'ok' ? 'text-emerald-300' : 'text-rose-300'}`}>{msg}</div>
          )}
          {status === 'ok' && (
            <Link to="/dashboard" className="block text-center text-sm text-gold-400">
              Continue to Dashboard →
            </Link>
          )}
        </form>
      </Card>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [info, setInfo] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string; devResetToken?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setInfo(res.devResetToken ? `${res.message} Dev Token: ${res.devResetToken}` : res.message);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <h1 className="text-3xl font-bold text-white">Forgot Password</h1>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Button type="submit" className="w-full">
            Send Reset Link
          </Button>
          {info && <div className="break-all rounded-xl bg-sky-500/10 p-3 text-xs text-sky-200">{info}</div>}
        </form>
      </Card>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ token, password }) });
    setDone(true);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <h1 className="text-3xl font-bold text-white">Reset Password</h1>
        {done ? (
          <div className="mt-4 text-sm text-emerald-300">
            Password reset complete. <Link to="/login" className="text-gold-400 underline">Log in</Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-4">
            <Input label="Reset Token" value={token} onChange={(e) => setToken(e.target.value)} required />
            <Input label="New Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
            <Button type="submit" className="w-full">
              Reset Password
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
