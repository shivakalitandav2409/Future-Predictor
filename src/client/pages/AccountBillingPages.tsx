import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Badge, Button, Card, Input, LoadingSpinner } from '../components/ui/Primitives';

export function WalletPage() {
  const { refresh } = useAuth();
  const qc = useQueryClient();
  const [amountInr, setAmountInr] = useState('500');
  const [couponCode, setCouponCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['wallet'],
    queryFn: () =>
      apiFetch<{
        balanceInr: number;
        transactions: any[];
        paymentMode: string;
        razorpayConfigured: boolean;
      }>('/api/wallet'),
  });

  const handleRecharge = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setBusy(true);
    try {
      const order = await apiFetch<any>('/api/payments/orders', {
        method: 'POST',
        body: JSON.stringify({ amountInr: Number(amountInr), couponCode: couponCode || undefined }),
      });

      if (order.mode === 'sandbox' && order.sandboxVerification) {
        const verified = await apiFetch<any>('/api/payments/verify', {
          method: 'POST',
          body: JSON.stringify({
            providerOrderId: order.providerOrderId,
            providerPaymentId: order.sandboxVerification.paymentId,
            signature: order.sandboxVerification.signature,
          }),
        });
        setStatusMsg(`Sandbox recharge verified on server! New balance: ₹${verified.balanceInr}`);
        await qc.invalidateQueries({ queryKey: ['wallet'] });
        await refresh();
      } else {
        setStatusMsg(`Order ${order.providerOrderId} created. Complete Razorpay checkout in live mode.`);
      }
    } catch (err: any) {
      setStatusMsg(err?.message ?? 'Recharge failed');
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-white">Wallet & Transactions</h1>
        <Badge tone={data?.paymentMode === 'sandbox' ? 'sky' : 'emerald'}>
          Payment Mode: {data?.paymentMode?.toUpperCase()}
        </Badge>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <div className="text-xs uppercase text-gold-300">Available Wallet Balance</div>
          <div className="mt-2 text-4xl font-bold text-white">₹{data?.balanceInr ?? 0}</div>
          <p className="mt-2 text-xs text-slate-400">
            All credits and debits are recorded in an idempotent, server-verified ledger.
          </p>
        </Card>

        <Card>
          <h2 className="text-xl font-bold text-white">Recharge Wallet</h2>
          <form onSubmit={handleRecharge} className="mt-4 space-y-3">
            <Input
              label="Amount (INR)"
              type="number"
              min={50}
              max={100000}
              value={amountInr}
              onChange={(e) => setAmountInr(e.target.value)}
              required
            />
            <Input
              label="Coupon Code (optional, e.g. ASTRA20)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            />
            <Button type="submit" disabled={busy}>
              {busy ? 'Processing...' : 'Proceed to Recharge'}
            </Button>
            {statusMsg && <div className="text-xs text-emerald-300">{statusMsg}</div>}
          </form>
        </Card>
      </div>

      <Card>
        <h2 className="mb-4 text-xl font-bold text-white">Transaction Ledger</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-xs uppercase text-gold-300">
              <tr>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">Description</th>
                <th className="py-2 pr-4">Amount</th>
                <th className="py-2">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data?.transactions.map((t) => (
                <tr key={t.id}>
                  <td className="py-2 pr-4 text-xs text-slate-400">{t.created_at}</td>
                  <td className="py-2 pr-4">
                    <Badge tone={t.entry_type === 'credit' || t.entry_type === 'refund' ? 'emerald' : 'rose'}>
                      {t.entry_type}
                    </Badge>
                  </td>
                  <td className="py-2 pr-4 text-slate-200">{t.description}</td>
                  <td className="py-2 pr-4 font-semibold text-white">₹{t.amount_inr}</td>
                  <td className="py-2 font-mono text-xs text-slate-300">₹{t.balance_after_inr}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function SubscriptionPage() {
  const qc = useQueryClient();
  const { refresh } = useAuth();
  const [msg, setMsg] = useState('');

  const { data: plansData } = useQuery({
    queryKey: ['plans'],
    queryFn: () => apiFetch<{ plans: any[] }>('/api/plans'),
  });
  const { data: mySub } = useQuery({
    queryKey: ['my-sub'],
    queryFn: () => apiFetch<{ subscription: any }>('/api/subscriptions/me'),
  });

  const subscribe = async (planId: string) => {
    setMsg('');
    try {
      await apiFetch('/api/subscriptions/subscribe', { method: 'POST', body: JSON.stringify({ planId }) });
      setMsg('Subscription activated!');
      await qc.invalidateQueries({ queryKey: ['my-sub'] });
      await refresh();
    } catch (err: any) {
      setMsg(err?.message ?? 'Failed to subscribe');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white">Subscription Management</h1>
      {mySub?.subscription && (
        <Card className="border-emerald-500/30">
          <div className="text-xs uppercase text-emerald-300">Active Plan</div>
          <div className="mt-1 text-2xl font-bold text-white">{mySub.subscription.plan_name}</div>
          <div className="text-xs text-slate-400">
            Valid until {mySub.subscription.current_period_end.slice(0, 10)}
          </div>
        </Card>
      )}
      {msg && <div className="text-sm text-gold-300">{msg}</div>}
      <div className="grid gap-5 md:grid-cols-3">
        {plansData?.plans.map((p) => (
          <Card key={p.id}>
            <h3 className="text-xl font-bold text-white">{p.name}</h3>
            <div className="mt-2 text-2xl font-bold text-gold-300">₹{p.price_monthly_inr}/mo</div>
            <div className="mt-2 text-xs text-slate-400">
              {p.ai_messages_per_day} AI questions/day • {p.birth_profiles_limit} birth profiles
            </div>
            <Button size="sm" className="mt-4 w-full" onClick={() => subscribe(p.id)}>
              Activate Plan
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => apiFetch<{ notifications: any[] }>('/api/notifications'),
  });
  if (isLoading) return <LoadingSpinner />;
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-white">Notifications</h1>
      {data?.notifications.map((n) => (
        <Card key={n.id} className="flex items-center justify-between">
          <div>
            <div className="font-semibold text-white">{n.title}</div>
            <div className="text-sm text-slate-300">{n.body}</div>
          </div>
          {n.is_read === 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                await apiFetch(`/api/notifications/${n.id}/read`, { method: 'PATCH' });
                await qc.invalidateQueries({ queryKey: ['notifications'] });
              }}
            >
              Mark Read
            </Button>
          )}
        </Card>
      ))}
    </div>
  );
}

export function SettingsPrivacyPage() {
  const { user, consents, refresh, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [saved, setSaved] = useState(false);

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => apiFetch<{ sessions: any[] }>('/api/auth/sessions'),
  });

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/auth/profile', { method: 'PATCH', body: JSON.stringify({ fullName }) });
    await refresh();
    setSaved(true);
  };

  const toggleConsent = async (consentType: string, granted: boolean) => {
    await apiFetch('/api/auth/consents', {
      method: 'POST',
      body: JSON.stringify({ consentType, granted }),
    });
    await refresh();
  };

  const exportData = async () => {
    const data = await apiFetch('/api/auth/export-data');
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'astraveda-data-export.json';
    a.click();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white">Account Settings & Privacy</h1>

      <Card>
        <h2 className="text-xl font-bold text-white">Profile Details</h2>
        <form onSubmit={saveProfile} className="mt-4 flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[240px]">
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <Button type="submit">Save Changes</Button>
          {saved && <span className="text-xs text-emerald-300">Saved!</span>}
        </form>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-xl font-bold text-white">Data Consents</h2>
        <label className="flex items-center justify-between text-sm text-slate-200">
          <span>Allow AI Astrologer to read my saved birth chart placements</span>
          <input
            type="checkbox"
            checked={Boolean(consents.ai_chart_processing)}
            onChange={(e) => toggleConsent('ai_chart_processing', e.target.checked)}
          />
        </label>
        <label className="flex items-center justify-between text-sm text-slate-200">
          <span>Allow sharing my primary birth chart with booked astrologers</span>
          <input
            type="checkbox"
            checked={Boolean(consents.astrologer_chart_sharing)}
            onChange={(e) => toggleConsent('astrologer_chart_sharing', e.target.checked)}
          />
        </label>
      </Card>

      <Card>
        <h2 className="mb-3 text-xl font-bold text-white">Active Sessions</h2>
        <div className="space-y-2 text-xs text-slate-300">
          {sessionsData?.sessions.map((s) => (
            <div key={s.id} className="flex justify-between rounded-lg bg-cosmic-950/60 p-2.5">
              <span>{s.user_agent ?? 'Session'} • {s.ip_address}</span>
              <span>{s.isCurrent ? 'Current' : s.created_at}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="border-rose-500/30">
        <h2 className="text-xl font-bold text-white">Data Export & Account Deletion</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={exportData}>
            Export My Data (JSON)
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (confirm('Permanently delete your account and all birth profiles?')) {
                await apiFetch('/api/auth/account', { method: 'DELETE' });
                await logout();
              }
            }}
          >
            Delete Account Permanently
          </Button>
        </div>
      </Card>
    </div>
  );
}
