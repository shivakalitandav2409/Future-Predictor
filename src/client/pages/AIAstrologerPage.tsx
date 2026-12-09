import React, { useState } from 'react';
import { Copy, RefreshCw, Send, Sparkles, Trash2 } from 'lucide-react';
import { calculateCurrentTransits, generateRuleBasedInterpretation } from '@astrology/index';
import { apiFetch } from '../lib/api';
import { useBirth } from '../lib/birthContext';
import { BirthProfileForm } from '../components/BirthProfileForm';
import { Badge, Button, Card } from '../components/ui/Primitives';

const QUESTION_GROUPS = [
  {
    label: 'Career & Profession',
    questions: [
      'What does my chart indicate about my career?',
      'Which planetary periods are relevant to my professional life?',
      'What are the traditional interpretations of my tenth house?',
    ],
  },
  {
    label: 'Marriage & Relationships',
    questions: [
      'What does my chart indicate about marriage?',
      'What does my seventh house represent?',
      'What compatibility factors should I understand?',
    ],
  },
  {
    label: 'Money & Prosperity',
    questions: [
      'What does my chart indicate about wealth?',
      'What are the traditional interpretations of my second and eleventh houses?',
    ],
  },
  {
    label: 'Education & Personal Growth',
    questions: [
      'Which astrological factors are traditionally associated with education?',
      'What does my current Dasha indicate?',
    ],
  },
  {
    label: 'Planetary Analysis',
    questions: [
      'Explain my Saturn placement.',
      'What does Rahu signify in my chart?',
      'Explain my Moon Nakshatra.',
    ],
  },
  {
    label: 'General',
    questions: [
      'Give me a detailed Kundli interpretation.',
      'Explain my important planetary periods.',
      'Explain my current planetary transits.',
    ],
  },
];

export default function AIAstrologerPage() {
  const { profile, chart, chatHistory, setProfile, setChatHistory, clearAllData } = useBirth();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showBirthEditor, setShowBirthEditor] = useState(false);

  const askQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || sending) return;

    const userMsg = { id: `u_${Date.now()}`, role: 'user' as const, content: q };
    const nextHistory = [...chatHistory, userMsg];
    setChatHistory(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await apiFetch<{
        content: string;
        source: 'workers_ai' | 'rule_based_fallback';
        model: string;
        notice?: string;
      }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          question: q,
          nativeName: profile?.fullName || undefined,
          chart,
          history: chatHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      setChatHistory((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.content,
          source: res.source,
          model: res.model,
          notice: res.notice,
        },
      ]);
    } catch {
      // Offline / static-only fallback using deterministic Jyotish rules
      const fallbackText = generateRuleBasedInterpretation(q, chart, calculateCurrentTransits('lahiri'));
      setChatHistory((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: fallbackText,
          source: 'rule_based_fallback',
          model: 'deterministic-jyotish-rules-v1',
          notice: 'AI endpoint unreachable; answered using deterministic offline Jyotish interpretation rules.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const regenerateLast = () => {
    const lastUser = [...chatHistory].reverse().find((m) => m.role === 'user');
    if (lastUser) askQuestion(lastUser.content);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge tone="gold">Free • No Login • Chart-Aware</Badge>
          <h1 className="mt-2 text-4xl font-bold text-white">AI Personal Astrologer</h1>
          <p className="text-sm text-slate-300">
            {chart
              ? `Using calculated chart for ${profile?.fullName || profile?.birthDate} (${chart.moonSign} Moon, ${chart.janmaNakshatra}).`
              : 'Enter your birth details below or ask general Vedic astrology questions.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setShowBirthEditor(!showBirthEditor)}>
            {profile ? (showBirthEditor ? 'Hide Birth Form' : 'Edit Birth Details') : 'Enter Birth Details'}
          </Button>
          {chatHistory.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setChatHistory([])}>
              <Trash2 className="h-4 w-4" /> Clear Chat
            </Button>
          )}
        </div>
      </div>

      {(!profile || showBirthEditor) && (
        <Card className="animate-fade-up">
          <BirthProfileForm
            initialProfile={profile}
            onReset={clearAllData}
            submitLabel="Use These Birth Details"
            onSubmit={(data) => {
              setProfile(data);
              setShowBirthEditor(false);
            }}
          />
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Suggested Questions */}
        <Card className="lg:col-span-1 space-y-4 max-h-[600px] overflow-y-auto">
          <div className="text-xs font-semibold uppercase tracking-wider text-gold-300">Suggested Questions</div>
          {QUESTION_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-200">{group.label}</div>
              {group.questions.map((q) => (
                <button
                  key={q}
                  onClick={() => askQuestion(q)}
                  className="block w-full rounded-xl border border-slate-800 bg-[#050816]/70 px-3 py-2 text-left text-xs text-slate-300 transition hover:border-gold-500/40 hover:text-gold-300"
                >
                  {q}
                </button>
              ))}
            </div>
          ))}
        </Card>

        {/* Chat Area */}
        <Card className="lg:col-span-2 flex min-h-[540px] flex-col justify-between">
          <div className="max-h-[440px] space-y-4 overflow-y-auto pr-1">
            {chatHistory.length === 0 ? (
              <div className="py-14 text-center">
                <Sparkles className="mx-auto h-9 w-9 text-gold-400" />
                <h2 className="mt-3 text-2xl font-bold text-white">Ask Your Cosmic Question</h2>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
                  Pick a suggested prompt on the left or ask anything about your career, relationships, Dasha, or
                  transits.
                </p>
              </div>
            ) : (
              chatHistory.map((m) => (
                <div
                  key={m.id}
                  className={`animate-fade-up rounded-2xl p-4 text-sm ${
                    m.role === 'user'
                      ? 'ml-8 border border-gold-500/30 bg-gold-500/15 text-white'
                      : 'mr-8 border border-slate-800 bg-[#050816]/85 text-slate-200'
                  }`}
                >
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gold-300">
                        {m.role === 'user' ? 'You' : 'AstraVeda AI'}
                      </span>
                      {m.source === 'workers_ai' && <Badge tone="emerald">Live Workers AI</Badge>}
                      {m.source === 'rule_based_fallback' && <Badge tone="sky">Rule-Based Fallback</Badge>}
                    </div>
                    {m.role === 'assistant' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigator.clipboard.writeText(m.content)}
                          title="Copy response"
                          className="hover:text-gold-300"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={regenerateLast} title="Regenerate" className="hover:text-gold-300">
                          <RefreshCw className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  {m.notice && <div className="mb-2 text-[11px] text-sky-300/90">{m.notice}</div>}
                  <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>
                </div>
              ))
            )}
            {sending && (
              <div className="mr-8 rounded-2xl border border-slate-800 bg-[#050816]/70 p-4 text-xs text-gold-300">
                Reading your validated chart placements...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              askQuestion(input);
            }}
            className="mt-4 flex gap-2 border-t border-slate-800 pt-4"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your career, marriage, Dasha, or transits..."
              className="flex-1 rounded-xl border border-slate-700 bg-[#050816] px-4 py-2.5 text-sm text-white focus:border-gold-500 focus:outline-none"
            />
            <Button type="submit" disabled={sending}>
              <Send className="h-4 w-4" />
              {sending ? 'Thinking...' : 'Ask'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
