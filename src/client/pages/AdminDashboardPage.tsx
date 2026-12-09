import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { Badge, Button, Card, Input, LoadingSpinner } from '../components/ui/Primitives';

export function AdminDashboardPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'overview' | 'users' | 'astrologers' | 'blog' | 'flags' | 'audit'>('overview');
  const [blogTitle, setBlogTitle] = useState('');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogContent, setBlogContent] = useState('');

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: () => apiFetch<any>('/api/admin/analytics'),
  });
  const { data: usersData } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => apiFetch<{ users: any[] }>('/api/admin/users'),
    enabled: tab === 'users',
  });
  const { data: astrosData } = useQuery({
    queryKey: ['admin-astrologers'],
    queryFn: () => apiFetch<{ astrologers: any[] }>('/api/admin/astrologers'),
    enabled: tab === 'astrologers',
  });
  const { data: flagsData } = useQuery({
    queryKey: ['admin-flags'],
    queryFn: () => apiFetch<{ flags: any[] }>('/api/admin/feature-flags'),
    enabled: tab === 'flags',
  });
  const { data: auditData } = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () => apiFetch<{ logs: any[] }>('/api/admin/audit-logs'),
    enabled: tab === 'audit',
  });

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-white">Platform Administration</h1>
        <div className="flex flex-wrap gap-2">
          {(['overview', 'users', 'astrologers', 'blog', 'flags', 'audit'] as const).map((t) => (
            <Button key={t} size="sm" variant={tab === t ? 'primary' : 'secondary'} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Button>
          ))}
        </div>
      </div>

      {tab === 'overview' && analytics && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <div className="text-xs uppercase text-gold-300">Total Users</div>
            <div className="mt-1 text-3xl font-bold text-white">{analytics.totalUsers}</div>
          </Card>
          <Card>
            <div className="text-xs uppercase text-gold-300">Total Bookings</div>
            <div className="mt-1 text-3xl font-bold text-white">{analytics.totalBookings}</div>
          </Card>
          <Card>
            <div className="text-xs uppercase text-gold-300">Paid Revenue</div>
            <div className="mt-1 text-3xl font-bold text-emerald-300">₹{analytics.revenueInr}</div>
          </Card>
          <Card>
            <div className="text-xs uppercase text-gold-300">AI Messages / Tokens</div>
            <div className="mt-1 text-2xl font-bold text-sky-300">
              {analytics.aiMessages} ({analytics.aiTokens} tok)
            </div>
          </Card>
        </div>
      )}

      {tab === 'users' && (
        <Card>
          <h2 className="mb-3 text-xl font-bold text-white">User Management</h2>
          <div className="divide-y divide-slate-800 text-sm">
            {usersData?.users.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="font-semibold text-white">{u.full_name}</span> ({u.email})
                  <Badge tone="gold" className="ml-2">{u.role}</Badge>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await apiFetch(`/api/admin/users/${u.id}`, {
                      method: 'PATCH',
                      body: JSON.stringify({ isActive: u.is_active !== 1 }),
                    });
                    await qc.invalidateQueries({ queryKey: ['admin-users'] });
                  }}
                >
                  {u.is_active === 1 ? 'Suspend' : 'Activate'}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'astrologers' && (
        <Card>
          <h2 className="mb-3 text-xl font-bold text-white">Astrologer Approval</h2>
          <div className="divide-y divide-slate-800 text-sm">
            {astrosData?.astrologers.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-2.5">
                <div>
                  <span className="font-semibold text-white">{a.display_name}</span>
                  <Badge tone={a.approval_status === 'approved' ? 'emerald' : 'rose'} className="ml-2">
                    {a.approval_status}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={async () => {
                      await apiFetch(`/api/admin/astrologers/${a.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ approvalStatus: 'approved' }),
                      });
                      await qc.invalidateQueries({ queryKey: ['admin-astrologers'] });
                    }}
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={async () => {
                      await apiFetch(`/api/admin/astrologers/${a.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ approvalStatus: 'suspended' }),
                      });
                      await qc.invalidateQueries({ queryKey: ['admin-astrologers'] });
                    }}
                  >
                    Suspend
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'blog' && (
        <Card>
          <h2 className="mb-4 text-xl font-bold text-white">Publish Blog Article</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/admin/blog', {
                method: 'POST',
                body: JSON.stringify({ title: blogTitle, excerpt: blogExcerpt, contentMd: blogContent }),
              });
              setBlogTitle('');
              setBlogExcerpt('');
              setBlogContent('');
            }}
            className="space-y-3"
          >
            <Input label="Title" value={blogTitle} onChange={(e) => setBlogTitle(e.target.value)} required />
            <Input label="Excerpt" value={blogExcerpt} onChange={(e) => setBlogExcerpt(e.target.value)} required />
            <textarea
              rows={5}
              placeholder="Markdown content..."
              value={blogContent}
              onChange={(e) => setBlogContent(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-cosmic-950 p-3 text-sm text-white"
              required
            />
            <Button type="submit">Publish Article</Button>
          </form>
        </Card>
      )}

      {tab === 'flags' && (
        <Card>
          <h2 className="mb-3 text-xl font-bold text-white">Feature Flags</h2>
          <div className="space-y-3">
            {flagsData?.flags.map((f) => (
              <div key={f.key} className="flex items-center justify-between rounded-xl bg-cosmic-950/60 p-3 text-sm">
                <div>
                  <div className="font-semibold text-white">{f.key}</div>
                  <div className="text-xs text-slate-400">{f.description}</div>
                </div>
                <Button
                  size="sm"
                  variant={f.enabled === 1 ? 'primary' : 'secondary'}
                  onClick={async () => {
                    await apiFetch('/api/admin/feature-flags', {
                      method: 'PATCH',
                      body: JSON.stringify({ key: f.key, enabled: f.enabled !== 1 }),
                    });
                    await qc.invalidateQueries({ queryKey: ['admin-flags'] });
                  }}
                >
                  {f.enabled === 1 ? 'Enabled' : 'Disabled'}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'audit' && (
        <Card>
          <h2 className="mb-3 text-xl font-bold text-white">Audit Logs</h2>
          <div className="space-y-2 text-xs">
            {auditData?.logs.map((l) => (
              <div key={l.id} className="flex justify-between rounded-lg bg-cosmic-950/60 p-2.5">
                <span>
                  <strong className="text-gold-300">{l.action}</strong> • {l.actor_email ?? 'system'} ({l.target_type})
                </span>
                <span className="text-slate-400">{l.created_at}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
