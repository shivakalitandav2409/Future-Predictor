import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, MessageSquare, Send, Star, Video } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Badge, Button, Card, EmptyState, Input, LoadingSpinner } from '../components/ui/Primitives';

export function AstrologerDirectoryPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [language, setLanguage] = useState('');
  const [onlineOnly, setOnlineOnly] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['astrologers', search, category, language, onlineOnly],
    queryFn: () =>
      apiFetch<{ astrologers: any[] }>(
        `/api/astrologers?q=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}&language=${encodeURIComponent(language)}&onlineOnly=${onlineOnly}`
      ),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-8">
        <Badge tone="gold">Verified Experts</Badge>
        <h1 className="mt-2 text-4xl font-bold text-white">Consult Vedic Astrologers</h1>
        <p className="mt-1 text-slate-300">Book live chat, audio, or scheduled consultations with vetted practitioners.</p>
      </div>

      <Card className="mb-8">
        <div className="grid gap-4 sm:grid-cols-4">
          <Input placeholder="Search name or specialty..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-700 bg-cosmic-950 px-3 py-2.5 text-sm text-white"
          >
            <option value="">All Specialties</option>
            <option value="Vedic">Vedic Jyotish</option>
            <option value="Marriage">Marriage & Compatibility</option>
            <option value="Career">Career & Finance</option>
            <option value="Numerology">Vedic Numerology</option>
            <option value="Vastu">Vastu Shastra</option>
          </select>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-xl border border-slate-700 bg-cosmic-950 px-3 py-2.5 text-sm text-white"
          >
            <option value="">All Languages</option>
            <option value="English">English</option>
            <option value="Hindi">Hindi</option>
            <option value="Tamil">Tamil</option>
            <option value="Bengali">Bengali</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-slate-200">
            <input type="checkbox" checked={onlineOnly} onChange={(e) => setOnlineOnly(e.target.checked)} />
            Online now only
          </label>
        </div>
      </Card>

      {isLoading ? (
        <LoadingSpinner />
      ) : !data?.astrologers.length ? (
        <EmptyState title="No Astrologers Match" description="Try clearing one of your search filters." />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.astrologers.map((a) => {
            const specs: string[] = JSON.parse(a.specialties || '[]');
            const langs: string[] = JSON.parse(a.languages || '[]');
            return (
              <Card key={a.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xl font-bold text-white flex items-center gap-1.5">
                        {a.display_name}
                        {a.is_verified === 1 && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                      </h3>
                      <p className="text-xs text-slate-400">{a.experience_years} yrs exp • {a.credentials}</p>
                    </div>
                    <Badge tone={a.is_online === 1 ? 'emerald' : 'slate'}>
                      {a.is_online === 1 ? 'Online' : 'Scheduled'}
                    </Badge>
                  </div>

                  <p className="mt-3 text-sm text-slate-300 line-clamp-3">{a.bio}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {specs.map((s) => (
                      <Badge key={s} tone="gold">{s}</Badge>
                    ))}
                  </div>
                  <div className="mt-2 text-xs text-slate-400">Languages: {langs.join(', ')}</div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                  <div>
                    <div className="flex items-center gap-1 text-sm font-semibold text-gold-300">
                      <Star className="h-4 w-4 fill-gold-400 text-gold-400" />
                      {a.rating_avg} <span className="text-xs text-slate-400">({a.review_count})</span>
                    </div>
                    <div className="text-xs text-slate-300">₹{a.session_price_inr} / session</div>
                  </div>
                  <Link to={`/astrologers/${a.slug}`}>
                    <Button size="sm">View & Book</Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AstrologerProfilePage() {
  const { slug } = useParams();
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'chat' | 'audio' | 'video'>('chat');
  const [scheduledAt, setScheduledAt] = useState(new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['astrologer', slug],
    queryFn: () => apiFetch<{ astrologer: any; availability: any[]; reviews: any[] }>(`/api/astrologers/${slug}`),
  });

  if (isLoading) return <LoadingSpinner />;
  const a = data?.astrologer;
  if (!a) return <div className="p-12 text-center text-slate-400">Astrologer not found.</div>;

  const bookSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setError('');
    setBooking(true);
    try {
      await apiFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          astrologerId: a.id,
          mode,
          scheduledAt,
          durationMinutes: 30,
          notes,
        }),
      });
      await refresh();
      navigate('/dashboard/bookings');
    } catch (err: any) {
      setError(err?.message ?? 'Booking failed');
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-6">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold text-white">{a.display_name}</h1>
              {a.is_verified === 1 && <Badge tone="emerald">Verified</Badge>}
            </div>
            <p className="mt-1 text-sm text-gold-300">{a.credentials} • {a.experience_years} years experience</p>
            <p className="mt-3 max-w-2xl text-sm text-slate-300">{a.bio}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-gold-300">₹{a.session_price_inr}</div>
            <div className="text-xs text-slate-400">30 min session • ₹{a.price_per_minute_inr}/min</div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="text-xl font-bold text-white">Book Consultation</h2>
          <form onSubmit={bookSession} className="mt-4 space-y-4">
            {error && <div className="rounded-xl bg-rose-500/15 p-3 text-xs text-rose-300">{error}</div>}
            <label className="block space-y-1.5">
              <span className="text-xs uppercase text-slate-300">Mode</span>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as any)}
                className="w-full rounded-xl border border-slate-700 bg-cosmic-950 px-3 py-2.5 text-sm text-white"
              >
                <option value="chat">Persistent Consultation Chat</option>
                <option value="audio">Audio Call (LiveKit/Daily)</option>
                <option value="video">Video Call (LiveKit/Daily)</option>
              </select>
            </label>
            <Input label="Preferred Date & Time" type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} required />
            <Input label="Question / Context (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <Button type="submit" className="w-full" disabled={booking}>
              {booking ? 'Confirming...' : `Confirm Booking (₹${a.session_price_inr})`}
            </Button>
          </form>
        </Card>

        <Card>
          <h2 className="text-xl font-bold text-white">Client Reviews ({data?.reviews.length ?? 0})</h2>
          <div className="mt-4 space-y-3">
            {!data?.reviews.length ? (
              <p className="text-sm text-slate-400">No reviews yet.</p>
            ) : (
              data.reviews.map((r) => (
                <div key={r.id} className="rounded-xl bg-cosmic-950/60 p-3 text-sm">
                  <div className="flex justify-between">
                    <span className="font-semibold text-white">{r.reviewer_name}</span>
                    <span className="text-gold-400">★ {r.rating}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{r.comment}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function BookingsPage() {
  const qc = useQueryClient();
  const { refresh } = useAuth();
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [chatText, setChatText] = useState('');
  const [videoNotice, setVideoNotice] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['bookings'],
    queryFn: () => apiFetch<{ bookings: any[] }>('/api/bookings'),
  });

  const activeId = selectedBookingId || data?.bookings[0]?.id || '';

  const { data: msgsData } = useQuery({
    queryKey: ['booking-messages', activeId],
    queryFn: () => apiFetch<{ messages: any[] }>(`/api/bookings/${activeId}/messages`),
    enabled: Boolean(activeId),
  });

  const sendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim() || !activeId) return;
    await apiFetch(`/api/bookings/${activeId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content: chatText.trim() }),
    });
    setChatText('');
    await qc.invalidateQueries({ queryKey: ['booking-messages', activeId] });
  };

  const checkVideo = async () => {
    setVideoNotice('');
    try {
      const res = await apiFetch(`/api/bookings/${activeId}/video-token`, { method: 'POST' });
      setVideoNotice(`Room ready: ${res.roomName}`);
    } catch (err: any) {
      setVideoNotice(err?.message ?? 'Video provider not configured');
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">Consultation Bookings</h1>
        <Link to="/astrologers"><Button size="sm">Book New Session</Button></Link>
      </div>

      {!data?.bookings.length ? (
        <EmptyState
          title="No Consultations Yet"
          description="Browse verified Vedic astrologers and book a chat or scheduled session."
          action={<Link to="/astrologers"><Button>Browse Astrologers</Button></Link>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-1">
            {data.bookings.map((b) => (
              <Card
                key={b.id}
                className={`cursor-pointer transition ${b.id === activeId ? 'border-gold-400' : ''}`}
              >
                <div onClick={() => setSelectedBookingId(b.id)}>
                  <div className="flex justify-between">
                    <span className="font-semibold text-white">{b.astrologer_name}</span>
                    <Badge tone={b.status === 'cancelled' ? 'rose' : 'emerald'}>{b.status}</Badge>
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {b.mode.toUpperCase()} • {b.scheduled_at} • ₹{b.amount_inr}
                  </div>
                </div>
                {b.status === 'confirmed' && (
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await apiFetch(`/api/bookings/${b.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ action: 'cancel' }),
                        });
                        await qc.invalidateQueries({ queryKey: ['bookings'] });
                        await refresh();
                      }}
                    >
                      Cancel & Refund
                    </Button>
                  </div>
                )}
              </Card>
            ))}
          </div>

          <Card className="lg:col-span-2 flex flex-col justify-between min-h-[420px]">
            <div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <MessageSquare className="h-4 w-4 text-gold-400" />
                  Consultation Chat
                </div>
                <Button size="sm" variant="secondary" onClick={checkVideo}>
                  <Video className="h-4 w-4" /> Join Audio/Video
                </Button>
              </div>
              {videoNotice && (
                <div className="mt-2 rounded-lg bg-amber-500/15 px-3 py-2 text-xs text-amber-200">{videoNotice}</div>
              )}

              <div className="mt-4 space-y-2.5 max-h-[280px] overflow-y-auto">
                {msgsData?.messages.map((m) => (
                  <div key={m.id} className="rounded-xl bg-cosmic-950/70 p-3 text-sm">
                    <span className="text-xs font-semibold text-gold-300">{m.sender_name}: </span>
                    <span className="text-slate-200">{m.content}</span>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={sendChat} className="mt-4 flex gap-2 border-t border-slate-800 pt-3">
              <input
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Write a message to your astrologer..."
                className="flex-1 rounded-xl border border-slate-700 bg-cosmic-950 px-3 py-2 text-sm text-white"
              />
              <Button type="submit" size="sm">
                <Send className="h-4 w-4" /> Send
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

export function AstrologerPortalPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['astrologer-portal'],
    queryFn: () => apiFetch<{ astrologer: any; bookings: any[]; earningsInr: number }>('/api/astrologer-portal/me'),
  });

  if (isLoading) return <LoadingSpinner />;
  if (!data?.astrologer) {
    return <EmptyState title="Astrologer Profile Not Found" description="Your account is not linked to an astrologer profile." />;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white">Astrologer Portal — {data.astrologer.display_name}</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="text-xs uppercase text-gold-300">Total Bookings</div>
          <div className="mt-1 text-3xl font-bold text-white">{data.bookings.length}</div>
        </Card>
        <Card>
          <div className="text-xs uppercase text-gold-300">Earnings</div>
          <div className="mt-1 text-3xl font-bold text-emerald-300">₹{data.earningsInr}</div>
        </Card>
        <Card>
          <div className="text-xs uppercase text-gold-300">Rating</div>
          <div className="mt-1 text-3xl font-bold text-gold-300">★ {data.astrologer.rating_avg}</div>
        </Card>
      </div>
      <Card>
        <h2 className="mb-3 text-xl font-bold text-white">Client Bookings</h2>
        {data.bookings.map((b) => (
          <div key={b.id} className="flex justify-between border-b border-slate-800 py-2.5 text-sm">
            <span>{b.client_name} ({b.mode})</span>
            <span className="text-gold-300">₹{b.amount_inr} • {b.status}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}
