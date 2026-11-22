import React from 'react';
import { FileCheck, Send, ShieldCheck, X } from 'lucide-react';
import type { AutofillPreview, AutofillResult, JobOpportunity } from '../../types/jobs';

interface ApplicationAutofillModalProps {
  isOpen: boolean;
  job: JobOpportunity | null;
  loading: boolean;
  preview: AutofillPreview | null;
  result: AutofillResult | null;
  confirmed: boolean;
  submitting: boolean;
  customAnswers: Record<string, string>;
  onClose: () => void;
  onDismissResult: () => void;
  onConfirmedChange: (val: boolean) => void;
  onAnswerChange: (fieldId: string, val: string) => void;
  onSubmit: () => void;
}

export const ApplicationAutofillModal: React.FC<ApplicationAutofillModalProps> = ({
  isOpen,
  job,
  loading,
  preview,
  result,
  confirmed,
  submitting,
  customAnswers,
  onClose,
  onDismissResult,
  onConfirmedChange,
  onAnswerChange,
  onSubmit,
}) => {
  if (!isOpen || !job) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-teal-500/30 rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
              <FileCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">Autonomous Application Auto-Filler</h3>
                <span className="px-2 py-0.5 rounded bg-teal-500/10 border border-teal-500/20 text-teal-300 font-mono text-xs uppercase font-bold">
                  {job.source_adapter || 'Greenhouse'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Auto-fills candidate details, resume attachment, and synthesizes answers to custom recruiter questions
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close Application Auto-Filler"
            className="text-slate-500 hover:text-white transition p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm text-slate-400">
              Analyzing {job.source_adapter || 'Greenhouse'} application fields and synthesizing tailored answers...
            </p>
          </div>
        ) : result ? (
          <div className="space-y-5 animate-in fade-in duration-300">
            <div className="p-6 rounded-2xl bg-emerald-950/20 border border-emerald-500/40 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto text-xl font-bold">
                ✓
              </div>
              <h4 className="text-lg font-bold text-white">Application Successfully Submitted</h4>
              <p className="text-xs text-slate-300 max-w-lg mx-auto">{result.message}</p>
              <div className="pt-2 flex items-center justify-center gap-4 text-xs font-mono flex-wrap">
                <span className="text-slate-400">
                  Receipt ID: <strong className="text-emerald-400">{result.confirmation_receipt_id}</strong>
                </span>
                <span className="text-slate-400">
                  Timestamp:{' '}
                  <strong className="text-slate-200">{new Date(result.submitted_at).toLocaleTimeString()}</strong>
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={onDismissResult}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold shadow-lg transition"
              >
                Done
              </button>
            </div>
          </div>
        ) : preview ? (
          <div className="space-y-5">
            <div className="p-3.5 rounded-xl bg-teal-950/30 border border-teal-500/30 flex items-start gap-2.5 text-xs text-teal-300">
              <ShieldCheck className="w-4 h-4 text-teal-400 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-white font-semibold">Affirmative Confirmation Guard Active:</strong> All form
                values have been pre-filled from Adam Blansett’s verified credentials. Review the answers below before
                confirming submission.
              </div>
            </div>

            {/* Candidate Info Grid */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
              <div className="font-bold text-white text-xs uppercase tracking-wider flex items-center justify-between">
                <span>1. Candidate Profile Data</span>
                <span className="text-emerald-400 font-mono text-[11px]">100% Verified Match</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Full Name</span>
                  <span className="text-white font-medium">Adam Blansett</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Email</span>
                  <span className="text-white font-medium">adamblansett@gmail.com</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Phone</span>
                  <span className="text-white font-medium">+1-555-019-2834</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Location</span>
                  <span className="text-white font-medium">Remote (US Citizen)</span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Work Authorization</span>
                  <span className="text-white font-medium">Authorized (No Sponsorship)</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Desired Base Floor</span>
                  <span className="text-emerald-400 font-medium font-mono">$185,000+ base</span>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">Resume Attached</span>
                  <span className="text-indigo-300 font-medium">{preview.resume_filename}</span>
                </div>
              </div>
            </div>

            {/* Custom Synthesized Questions */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-xs">
              <div className="font-bold text-white text-xs uppercase tracking-wider flex items-center justify-between">
                <span>2. Synthesized Recruiter Questions</span>
                <span className="text-teal-400 font-mono text-[11px]">AI Grounded & Editable</span>
              </div>

              {preview.fields
                .filter((f) => f.is_custom_question)
                .map((field) => (
                  <div key={field.field_id} className="space-y-1.5">
                    <label className="text-slate-300 font-medium block">{field.field_label}</label>
                    <textarea
                      rows={3}
                      value={customAnswers[field.field_id] || ''}
                      onChange={(e) => onAnswerChange(field.field_id, e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-teal-500"
                    />
                  </div>
                ))}
            </div>

            {preview.cover_letter_preview && (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                <span className="font-bold text-white uppercase tracking-wider block">
                  3. Tailored Cover Letter Preview
                </span>
                <div className="p-3 bg-slate-900 rounded-lg text-slate-300 font-mono text-[11px] whitespace-pre-wrap leading-relaxed max-h-32 overflow-y-auto border border-slate-800">
                  {preview.cover_letter_preview}
                </div>
              </div>
            )}

            <div className="p-4 rounded-xl bg-slate-950 border border-teal-500/40 flex items-center justify-between gap-4 flex-wrap">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => onConfirmedChange(e.target.checked)}
                  className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 bg-slate-900 border-slate-700"
                />
                <span className="text-xs text-white font-medium">
                  I have reviewed all pre-filled information and explicitly confirm submitting this application to{' '}
                  <strong>{job.company_name}</strong>.
                </span>
              </label>

              <button
                onClick={onSubmit}
                disabled={!confirmed || submitting}
                className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-white text-xs font-semibold shadow-lg shadow-teal-500/20 transition flex items-center gap-1.5 flex-shrink-0"
              >
                {submitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" /> Confirm & Submit Application
                  </>
                )}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
