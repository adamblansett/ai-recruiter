import React, { useState } from 'react';
import { BarChart2, Sparkles, X } from 'lucide-react';
import type { CompOfferPackage } from '../../types/jobs';

interface OfferComparisonModalProps {
  isOpen: boolean;
  onClose: () => void;
  offers: CompOfferPackage[];
}

export const OfferComparisonModal: React.FC<OfferComparisonModalProps> = ({
  isOpen,
  onClose,
  offers,
}) => {
  const [activeCompYear, setActiveCompYear] = useState<1 | 4>(1);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-violet-500/30 rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/20">
              <BarChart2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Multi-Offer Side-by-Side Comparison Matrix
              </h3>
              <p className="text-xs text-slate-400">
                Model 4-year cumulative compensation trajectories, equity vesting mechanics, and benefit parity
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setActiveCompYear(1)}
                className={`px-3 py-1 rounded-lg font-semibold transition ${
                  activeCompYear === 1
                    ? 'bg-violet-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Year 1 (Cash & Bridge)
              </button>
              <button
                onClick={() => setActiveCompYear(4)}
                className={`px-3 py-1 rounded-lg font-semibold transition ${
                  activeCompYear === 4
                    ? 'bg-violet-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                4-Year Cumulative
              </button>
            </div>

            <button
              onClick={onClose}
              aria-label="Close Offer Comparison Modal"
              className="text-slate-500 hover:text-white transition p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Offer Columns Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {offers.map((offer, idx) => {
            const year1TC = offer.base_salary + offer.equity_annual + offer.bonus_annual + offer.sign_on;
            const fourYearTC = offer.base_salary * 4 + offer.equity_4yr_total + offer.bonus_annual * 4 + offer.sign_on;
            const displayTC = activeCompYear === 1 ? year1TC : fourYearTC;

            return (
              <div
                key={offer.id}
                className={`p-5 rounded-2xl bg-slate-950/80 border space-y-4 flex flex-col justify-between shadow-xl ${
                  idx === 1 ? 'border-violet-500/40 ring-1 ring-violet-500/20' : 'border-slate-800'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-white">{offer.company_name}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {offer.stage}
                    </span>
                  </div>
                  <p className="text-xs text-indigo-300 font-medium">{offer.role_title}</p>

                  <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800/80 space-y-1">
                    <span className="text-[10px] uppercase font-mono text-slate-400 font-semibold block">
                      {activeCompYear === 1 ? 'Year 1 Total Compensation' : '4-Year Total Compensation'}
                    </span>
                    <div className="text-2xl font-black text-emerald-400 font-mono">
                      ${(displayTC / 1000).toFixed(0)}k
                    </div>
                    <span className="text-[10px] text-slate-500 block">
                      {activeCompYear === 1
                        ? `Includes $${offer.sign_on / 1000}k sign-on bonus bridge`
                        : 'Assumes standard 4-yr equity grant realization'}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs divide-y divide-slate-800/60 pt-1">
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-slate-400">Base Salary (Cash):</span>
                      <span className="font-mono font-semibold text-white">
                        ${(offer.base_salary / 1000).toFixed(0)}k
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5">
                      <span className="text-slate-400">Annualized Equity:</span>
                      <span className="font-mono font-semibold text-violet-300">
                        ${(offer.equity_annual / 1000).toFixed(0)}k/yr
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5">
                      <span className="text-slate-400">4-Yr Total Equity Grant:</span>
                      <span className="font-mono font-semibold text-violet-400">
                        ${(offer.equity_4yr_total / 1000).toFixed(0)}k
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5">
                      <span className="text-slate-400">Annual Target Bonus:</span>
                      <span className="font-mono font-semibold text-white">
                        ${(offer.bonus_annual / 1000).toFixed(0)}k
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5">
                      <span className="text-slate-400">Sign-on Cash Bridge:</span>
                      <span className="font-mono font-semibold text-amber-300">
                        ${(offer.sign_on / 1000).toFixed(0)}k
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/60 space-y-1.5 text-[11px]">
                    <div>
                      <span className="text-slate-500 block">Vesting Schedule:</span>
                      <span className="font-medium text-slate-300">{offer.vesting_schedule}</span>
                    </div>
                    <div className="pt-1 border-t border-slate-800/40 grid grid-cols-2 gap-1 text-[10px] text-slate-400">
                      <div>
                        401k Match: <strong className="text-white">${offer.match_401k.toLocaleString()}</strong>
                      </div>
                      <div>
                        Remote Fund: <strong className="text-white">${offer.remote_stipend.toLocaleString()}/yr</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Visual Cumulative Horizontal Comparison */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
            Relative Earning Velocity (First-Year vs 4-Year Trajectory)
          </span>
          <div className="space-y-3">
            {offers.map((o) => {
              const y1 = o.base_salary + o.equity_annual + o.bonus_annual + o.sign_on;
              const fourYr = o.base_salary * 4 + o.equity_4yr_total + o.bonus_annual * 4 + o.sign_on;
              const pct = Math.round((fourYr / 1600000) * 100);

              return (
                <div key={o.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{o.company_name}</span>
                    <span className="font-mono text-slate-400">
                      Y1: ${(y1 / 1000).toFixed(0)}k • 4-Yr Total:{' '}
                      <strong className="text-emerald-400">${(fourYr / 1000).toFixed(0)}k</strong>
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(20, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tactical Leverage Notes */}
        <div className="p-4 rounded-xl bg-violet-950/20 border border-violet-500/20 text-xs text-violet-300 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-violet-400 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="text-white font-semibold">Cross-Offer Negotiation Dynamic:</strong> Anthropic
            provides the highest nominal equity upside ($140k/yr), while Datadog offers the highest liquidity and
            predictable public equity. Use Anthropic&apos;s $240k base to negotiate Stripe and Datadog up from
            their initial $220k-$230k offers.
          </div>
        </div>
      </div>
    </div>
  );
};
