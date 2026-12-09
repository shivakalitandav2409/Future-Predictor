import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bookmark, Copy, Plus, Send, ShieldAlert, Sparkles, Trash2 } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Badge, Button, Card, LoadingSpinner } from '../components/ui/Primitives';

const SUGGESTED_QUESTIONS = [
  'How does my current Vimshottari Mahadasha influence my career?',
  'What do my Moon sign and Janma Nakshatra say about my strengths?',
  'Which planetary placements support relationships and marriage?',
  'How are current planetary transits interacting with my natal chart?',
];

export function AIAstrologerPage() {
  const { consents, refresh } = useAuth();
  const qc = useQueryClient();
  const [activeConvId, setActiveConvId] = useState<string>('');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [prompt, setPrompt] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const { data: statusData } = useQuery({
    queryKey: ['ai-status'],
    queryFn: () => apiFetch<{ configured: boolean; provider: string; model: string; isMockMode: boolean; message: string }>('/api/ai/status'),
  });

  const { data: profilesData } = useQuery({
    queryKey: ['profiles'],
    queryFn: () => apiFetch<{ profiles: any[] }>('/api/profiles'),
  });

  const { data: convsData, isLoading: loadingConvs } = useQuery({
    queryKey: ['ai-conversations'],
    queryFn: () => apiFetch<{ conversations: any[] }>('/api/ai/conversations'),
  });

  const currentConvId = activeConvId || convsData?.conversations[0]?.id || '';

  const { data: convDetail, isLoading: loadingMsgs } = useQuery({
    queryKey: ['ai-conversation', currentConvId],
    queryFn: () => apiFetch<{ conversation: any; messages: any[] }>(`/api/ai/conversations/${currentConvId}`),
    enabled: Boolean(currentConvId),
  });

  const grantConsent = async () => {
    await apiFetch('/api/auth/consents', {
      method: 'POST',
      body: JSON.stringify({ consentType: 'ai_chart_processing', granted: true }),
    });
    await refresh();
  };

  const createConversation = async () => {
    const bpId = selectedProfileId || profilesData?.profiles[0]?.id || null;
    const res = await apiFetch<{ id: string }>('/api/ai/conversations', {
      method: 'POST',
      body: JSON.stringify({
        title: `Jyotish Session ${new Date().toLocaleDateString()}`,
        birthProfileId: bpId,
      }),
    });
    setActiveConvId(res.id);
    await qc.invalidateQueries({ queryKey: ['ai-conversations'] });
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? prompt).trim();
    if (!text) return;
    setError('');
    setSending(true);
    try {
      let targetConv = currentConvId;
      if (!targetConv) {
        const bpId = selectedProfileId || profilesData?.profiles[0]?.id || null;
        const created = await apiFetch<{ id: string }>('/api/ai/conversations', {
          method: 'POST',
          body: JSON.stringify({ title: text.slice(0, 40), birthProfileId: bpId }),
        });
        targetConv = created.id;
        setActiveConvId(created.id);
        await qc.invalidateQueries({ queryKey: ['ai-conversations'] });
      }
      await apiFetch(`/api/ai/conversations/${targetConv}/messages`, {
        method: 'POST',
        body: JSON.stringify({ content: text }),
      });
      if (!textOverride) setPrompt('');
      await qc.invalidateQueries({ queryKey: ['ai-conversation', targetConv] });
    } catch (err: any) {
      setError(err?.message ?? 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">AI Vedic Astrologer</h1>
          <p className="text-xs text-slate-400">
            Grounded in your deterministic sidereal calculations. {statusData?.isMockMode && (
              <Badge tone="sky" className="ml-2">Dev Mock AI Active</Badge>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {profilesData?.profiles && profilesData.profiles.length > 0 && (
            <select
              value={selectedProfileId || profilesData.profiles[0].id}
              onChange={(e) => setSelectedProfileId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-cosmic-950 px-3 py-2 text-xs text-white"
            >
              {profilesData.profiles.map((p) => (
                <option key={p.id} value={p.id}>Chart: {p.full_name}</option>
              ))}
            </select>
          )}
          <Button size="sm" onClick={createConversation}>
            <Plus className="h-4 w-4" /> New Thread
          </Button>
        </div>
      </div>

      {!consents.ai_chart_processing && (
        <Card className="border-gold-500/40 bg-gold-500/10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 text-gold-400" />
              <div className="text-sm text-slate-200">
                <strong>Consent Required:</strong> Allow AstraVeda AI to process your saved birth chart placements for
                personalised guidance. Private chats are never used for model training.
              </div>
            </div>
            <Button size="sm" onClick={grantConsent}>
              Grant AI Chart Consent
            </Button>
          </div>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-4">
        <Card className="lg:col-span-1 space-y-2 max-h-[560px] overflow-y-auto">
          <div className="text-xs font-semibold uppercase tracking-wider text-gold-300">Conversations</div>
          {loadingConvs ? (
            <LoadingSpinner label="Loading..." />
          ) : (
            convsData?.conversations.map((c) => (
              <div
                key={c.id}
                className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs cursor-pointer ${
                  c.id === currentConvId
                    ? 'bg-gold-500/20 text-gold-300 border border-gold-500/30'
                    : 'bg-cosmic-950/60 text-slate-300 hover:bg-white/5'
                }`}
                onClick={() => setActiveConvId(c.id)}
              >
                <span className="truncate">{c.title}</span>
                <button
                  onClick={async (e) => {
                    e.stopPropagation();
                    await apiFetch(`/api/ai/conversations/${c.id}`, { method: 'DELETE' });
                    if (activeConvId === c.id) setActiveConvId('');
                    await qc.invalidateQueries({ queryKey: ['ai-conversations'] });
                  }}
                  className="ml-2 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </Card>

        <Card className="lg:col-span-3 flex flex-col justify-between min-h-[520px]">
          <div className="space-y-4 overflow-y-auto max-h-[420px] pr-1">
            {loadingMsgs ? (
              <LoadingSpinner />
            ) : !convDetail?.messages.length ? (
              <div className="py-8 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-gold-400" />
                <h3 className="mt-2 text-lg font-semibold text-white">Ask Your Personal Jyotish Assistant</h3>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendMessage(q)}
                      className="rounded-xl border border-gold-500/25 bg-cosmic-950/70 px-3 py-2 text-xs text-slate-200 hover:border-gold-400"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              convDetail.messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-2xl p-4 text-sm ${
                    m.role === 'user'
                      ? 'ml-8 bg-gold-500/15 border border-gold-500/25 text-white'
                      : 'mr-8 bg-cosmic-950/80 border border-slate-800 text-slate-200'
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-gold-300">
                      {m.role === 'user' ? 'You' : 'AstraVeda AI'}
                      {m.is_mock === 1 && ' (Dev Mock)'}
                    </span>
                    <div className="flex items-center gap-2">
                      {m.role === 'assistant' && (
                        <>
                          <button
                            onClick={() => navigator.clipboard.writeText(m.content)}
                            title="Copy response"
                            className="hover:text-gold-300"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => apiFetch(`/api/ai/messages/${m.id}/save`, { method: 'POST' })}
                            title="Save response"
                            className="hover:text-gold-300"
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
                </div>
              ))
            )}
          </div>

          <div className="mt-4 border-t border-slate-800 pt-4">
            {error && <div className="mb-2 text-xs text-rose-400">{error}</div>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex gap-2"
            >
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask about your career, marriage, Dasha, or transits..."
                className="flex-1 rounded-xl border border-slate-700 bg-cosmic-950 px-4 py-2.5 text-sm text-white focus:border-gold-500 focus:outline-none"
              />
              <Button type="submit" disabled={sending}>
                <Send className="h-4 w-4" />
                {sending ? 'Thinking...' : 'Ask'}
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}
