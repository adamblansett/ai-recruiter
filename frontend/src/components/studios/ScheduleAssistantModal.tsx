import React, { useState } from 'react';
import { AlertTriangle, Calendar, Check, CheckCircle2, Copy, X } from 'lucide-react';
import type { ConflictResolutionResult } from '../../types/jobs';

interface ScheduleAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ScheduleAssistantModal: React.FC<ScheduleAssistantModalProps> = ({ isOpen, onClose }) => {
  const [proposedMeetingDate, setProposedMeetingDate] = useState('2026-11-24');
  const [proposedMeetingTime, setProposedMeetingTime] = useState('09:30 AM');
  const [proposedCompany, setProposedCompany] = useState('Datadog');
  const [conflictResult, setConflictResult] = useState<ConflictResolutionResult | null>(null);
  const [checkingConflict, setCheckingConflict] = useState(false);
  const [copiedEmailSnippet, setCopiedEmailSnippet] = useState(false);

  if (!isOpen) return null;

  const handleCheckConflict = async () => {
    setCheckingConflict(true);
    setCopiedEmailSnippet(false);
    try {
      const res = await fetch('/api/v1/auth/google/calendar/resolve-conflicts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          proposed_date: proposedMeetingDate,
          proposed_time: proposedMeetingTime,
          duration_minutes: 30,
          company_name: proposedCompany,
          recruiter_name: 'Elena Rostova',
        }),
      });
      if (res.ok) {
        const data: ConflictResolutionResult = await res.json();
        setConflictResult(data);
      }
    } catch (e) {
      console.error('Failed to resolve calendar conflicts:', e);
    } finally {
      setCheckingConflict(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-sky-500/30 rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Multi-Calendar Conflict Resolver & Scheduling Assistant
              </h3>
              <p className="text-xs text-slate-400">
                Synchronizes with Google Calendar freeBusy, detects recruiter overlaps, and proposes non-conflicting
                30-min slots
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close Schedule Assistant"
            className="text-slate-500 hover:text-white transition p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input Form */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1">
            <label htmlFor="schedule-date" className="text-slate-400 block font-medium">
              Proposed Date
            </label>
            <input
              id="schedule-date"
              type="date"
              value={proposedMeetingDate}
              onChange={(e) => setProposedMeetingDate(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="schedule-time" className="text-slate-400 block font-medium">
              Proposed Time (EST)
            </label>
            <select
              id="schedule-time"
              value={proposedMeetingTime}
              onChange={(e) => setProposedMeetingTime(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-sky-500"
            >
              <option value="09:30 AM">09:30 AM (Daily Standup conflict)</option>
              <option value="11:00 AM">11:00 AM (Free Slot)</option>
              <option value="12:15 PM">12:15 PM (Midday Focus conflict)</option>
              <option value="02:00 PM">02:00 PM (Free Slot)</option>
              <option value="03:30 PM">03:30 PM (Free Slot)</option>
              <option value="04:30 PM">04:30 PM (Deep Work conflict)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="schedule-company" className="text-slate-400 block font-medium">
              Target Company
            </label>
            <input
              id="schedule-company"
              type="text"
              value={proposedCompany}
              onChange={(e) => setProposedCompany(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleCheckConflict}
            disabled={checkingConflict}
            className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shadow-sky-600/20 transition disabled:opacity-50"
          >
            {checkingConflict ? 'Checking Calendar...' : 'Check Conflicts & Resolve Slots'}
          </button>
        </div>

        {/* Conflict & Resolution Result */}
        {conflictResult && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {conflictResult.has_conflict ? (
              <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/30 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-rose-400 font-bold">
                  <AlertTriangle className="w-4 h-4" /> Calendar Conflict Detected
                </div>
                <p className="text-slate-300">
                  <strong>{conflictResult.proposed_time_slot}</strong>: {conflictResult.conflict_reason}
                </p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>
                  <strong>{conflictResult.proposed_time_slot}</strong> is completely clear with zero calendar conflicts!
                </span>
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <span className="font-bold text-white uppercase tracking-wider block">
                Recommended Non-Overlapping 30-Min Windows (EST)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {conflictResult.recommended_alternative_slots.slice(0, 3).map((s, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-sky-400 font-bold block">{s.date_label}</span>
                    <span className="text-slate-300 font-mono text-[11px]">
                      {s.start_time} – {s.end_time} {s.timezone}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white uppercase tracking-wider">
                  Auto-Populated Email Response
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(conflictResult.email_response_snippet);
                    setCopiedEmailSnippet(true);
                    setTimeout(() => setCopiedEmailSnippet(false), 2000);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1 transition"
                >
                  {copiedEmailSnippet ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  {copiedEmailSnippet ? 'Copied' : 'Copy Email Script'}
                </button>
              </div>
              <pre className="p-3 rounded-lg bg-slate-900 text-slate-300 font-mono text-[11px] whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto border border-slate-800">
                {conflictResult.email_response_snippet}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
