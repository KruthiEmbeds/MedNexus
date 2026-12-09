import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { parseNarrativeLines } from './engine';
import type { AIDecisionBrief } from '../../types/domain';
import { Badge, Button, ErrorBanner, SkeletonLoader } from '../../components/ui/Primitives';

export default function DecisionIntelligenceView() {
  const [brief, setBrief] = useState<AIDecisionBrief | null>(null);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');

  const load = async (q = '') => {
    if (q) setAsking(true);
    else setLoading(true);
    setError('');
    try {
      const res = await api.askAiDecision(q);
      setBrief(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load AI decision brief');
    } finally {
      setLoading(false);
      setAsking(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const parsedLines = useMemo(() => (brief ? parseNarrativeLines(brief.narrative) : []), [brief]);

  if (loading) return <SkeletonLoader rows={6} label="Synthesizing grounded AI decision brief..." />;
  if (error || !brief) return <ErrorBanner message={error || 'No brief available'} onRetry={() => load()} />;

  return (
    <div className="space-y-6">
      <section className="bg-surface-container border border-outline-variant rounded-md p-6 space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[24px] text-secondary" aria-hidden="true">neurology</span>
            <div>
              <h2 className="font-headline text-[18px] font-semibold text-on-surface">Executive Supply Intelligence Brief</h2>
              <p className="font-body text-[12px] text-on-surface-variant">Grounded strictly in deterministic backend calculations</p>
            </div>
          </div>
          <Badge variant="success" icon="verified">Engine: {brief.source}</Badge>
        </header>

        <div className="bg-surface-container-lowest border border-outline-variant rounded p-4 space-y-2 font-body text-[14px] leading-relaxed text-on-surface">
          {parsedLines.map((segments, i) => (
            <p key={i}>
              {segments.map((seg, j) =>
                seg.bold ? (
                  <strong key={j} className="font-semibold text-primary">
                    {seg.text}
                  </strong>
                ) : (
                  <React.Fragment key={j}>{seg.text}</React.Fragment>
                )
              )}
            </p>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(question);
          }}
          className="flex flex-wrap gap-3 pt-2"
        >
          <input
            type="text"
            aria-label="Ask AI Decision Engine"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about critical stockouts, transfers, or procurement priorities..."
            className="flex-1 min-w-[260px] px-3 py-2 rounded bg-surface-container-lowest border border-outline-variant text-[14px] text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
          />
          <Button type="submit" variant="teal" icon="send" disabled={asking}>
            {asking ? 'Analyzing...' : 'Ask Decision Engine'}
          </Button>
        </form>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-surface-container border border-outline-variant rounded-md p-5 space-y-3">
          <h3 className="font-title text-[15px] font-semibold text-on-surface">
            Top Critical Stockouts ({brief.summary.critical_stockouts_count})
          </h3>
          <ul className="space-y-2 text-[13px] text-on-surface-variant">
            {brief.summary.top_critical_stockouts.map((line, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-error shrink-0" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-surface-container border border-outline-variant rounded-md p-5 space-y-3">
          <h3 className="font-title text-[15px] font-semibold text-on-surface">
            Priority Redistributions ({brief.summary.feasible_transfers})
          </h3>
          <ul className="space-y-2 text-[13px] text-on-surface-variant">
            {brief.summary.top_transfers.map((line, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-secondary shrink-0" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
