import React, { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Maximize2,
  Minimize2,
  Presentation,
  X,
} from 'lucide-react';

interface ExecutivePitchDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExecutivePitchDeckModal: React.FC<ExecutivePitchDeckModalProps> = ({ isOpen, onClose }) => {
  const [currentPitchSlide, setCurrentPitchSlide] = useState(0);
  const [pitchDeckFullscreen, setPitchDeckFullscreen] = useState(false);
  const [pitchDeckCopied, setPitchDeckCopied] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-50 flex items-center justify-center p-4 transition-all duration-300">
      <div
        className={`bg-slate-900 border border-amber-500/30 rounded-2xl w-full flex flex-col justify-between shadow-2xl transition-all ${
          pitchDeckFullscreen ? 'h-full max-h-screen p-8' : 'max-w-5xl max-h-[92vh] p-6'
        }`}
      >
        {/* Presentation Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Presentation className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Executive Engineering Pitch Deck
              </h3>
              <p className="text-xs text-slate-400">
                Presentation-ready dossier for VP of Engineering & CTO final rounds (Adam Blansett, 10+ Years Backend)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const md = `# Adam Blansett | Executive Engineering Pitch Deck\n**Role**: Staff / Principal Distributed Systems Architect\n**10+ Years Backend Mastery | $185,000+ Baseline Floor**\n\n1. 99.99% Availability at Scale\n2. 150k+ req/sec Kafka Ingestion\n3. Zero-Downtime PostgreSQL Live Partitioning\n4. 30-60-90 Day High-Impact Roadmap`;
                navigator.clipboard?.writeText(md);
                setPitchDeckCopied(true);
                setTimeout(() => setPitchDeckCopied(false), 2000);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition border border-slate-700"
            >
              {pitchDeckCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {pitchDeckCopied ? 'Copied Markdown' : 'Copy Markdown'}
            </button>
            <button
              onClick={() => setPitchDeckFullscreen(!pitchDeckFullscreen)}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              title="Toggle Fullscreen"
            >
              {pitchDeckFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              aria-label="Close Executive Pitch Deck"
              className="text-slate-500 hover:text-white transition p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Slide Body */}
        <div className="py-6 flex-1 flex flex-col justify-between overflow-y-auto">
          {currentPitchSlide === 0 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="space-y-2">
                <span className="px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-wider">
                  Slide 1 / 5 • Candidate Executive Thesis
                </span>
                <h2 className="text-3xl font-extrabold text-white">Adam Blansett</h2>
                <h4 className="text-lg text-indigo-400 font-semibold">
                  Staff / Principal Backend & Distributed Systems Architect
                </h4>
                <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                  10+ years architecting high-throughput distributed backends, resilient event-streaming architectures,
                  and production AI infrastructure. Proven record delivering 99.99% system availability, zero-downtime
                  database migrations servicing 15,000+ req/sec, and multi-million dollar cloud infrastructure
                  optimizations.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-2xl font-black text-emerald-400 font-mono">10+ Years</div>
                  <div className="text-xs text-slate-400 font-semibold mt-1">Backend & Systems Mastery</div>
                  <p className="text-[11px] text-slate-500 mt-2">
                    Python (FastAPI, Asyncio), PostgreSQL 16, Kafka, Redis, Docker
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-2xl font-black text-cyan-400 font-mono">99.99%</div>
                  <div className="text-xs text-slate-400 font-semibold mt-1">Production Uptime SLA</div>
                  <p className="text-[11px] text-slate-500 mt-2">
                    Self-healing architectures, circuit breakers & idempotency keys
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-2xl font-black text-amber-400 font-mono">$185,000+</div>
                  <div className="text-xs text-slate-400 font-semibold mt-1">Compensation Baseline Floor</div>
                  <p className="text-[11px] text-slate-500 mt-2">
                    Targeting $215k–$260k TC, 100% remote-first (US Citizen)
                  </p>
                </div>
              </div>
            </div>
          )}

          {currentPitchSlide === 1 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="space-y-1">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
                  Slide 2 / 5 • Engineering Impact & Scale
                </span>
                <h2 className="text-2xl font-extrabold text-white">Production Scale Pillars & Business Metrics</h2>
                <p className="text-xs text-slate-400">
                  Proven business ROI delivered across high-scale distributed infrastructures.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <span className="font-bold text-cyan-400 uppercase tracking-wider">
                    1. High-Throughput Streaming & Queues
                  </span>
                  <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
                    <li>Engineered Kafka & Celery pipelines processing 150k+ events/sec with sub-50ms P99 latency.</li>
                    <li>Designed automated dead-letter routing and reprocessing, eliminating manual interventions.</li>
                    <li>Configured Redis Cluster caching with 99.2% hit rates, protecting databases from surges.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <span className="font-bold text-emerald-400 uppercase tracking-wider">
                    2. Database Scale & ACID Integrity
                  </span>
                  <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
                    <li>Executed zero-downtime partitioning of 400M+ row PostgreSQL clusters during active traffic.</li>
                    <li>Implemented PgBouncer transaction-mode pooling to eliminate backend connection starvation.</li>
                    <li>Enforced strict idempotency keys across all transactional and billing API endpoints.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <span className="font-bold text-amber-400 uppercase tracking-wider">
                    3. Infrastructure Cost Efficiency
                  </span>
                  <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
                    <li>Reduced AWS ECS/RDS cloud expenditure by 38% while improving P99 latency by 45%.</li>
                    <li>Standardized multi-stage Docker containerization and Kubernetes deployments with CI/CD gates.</li>
                    <li>Integrated OpenTelemetry distributed tracing and Grafana dashboards for rapid incident MTTR.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <span className="font-bold text-indigo-400 uppercase tracking-wider">
                    4. Technical Leadership & Culture
                  </span>
                  <ul className="space-y-1.5 text-slate-300 list-disc list-inside">
                    <li>Directly mentored 15+ senior and staff engineers in distributed systems design and RFC reviews.</li>
                    <li>Established architectural decision records (ADRs) and concurrency safety standards.</li>
                    <li>Championed remote-first engineering culture with high psychological safety and autonomy.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {currentPitchSlide === 2 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="space-y-1">
                <span className="px-2.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold uppercase tracking-wider">
                  Slide 3 / 5 • Architectural Case Studies
                </span>
                <h2 className="text-2xl font-extrabold text-white">Proven Real-World Technical Execution</h2>
                <p className="text-xs text-slate-400">Battle-tested solutions under severe production constraints.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <h4 className="font-bold text-cyan-400 text-sm">Zero-Downtime Data Migration</h4>
                  <p className="text-slate-400 text-[11px]">
                    <strong>Challenge:</strong> Live partition migration across 400M records without customer errors.
                  </p>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside text-[11px]">
                    <li>Built dual-write shadow pipeline with asynchronous validation workers in Python/FastAPI.</li>
                    <li>Configured automated rollback thresholds and continuous drift verification.</li>
                    <li>Cutover executed in 0 seconds of user downtime.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <h4 className="font-bold text-amber-400 text-sm">Event Ingestion Backpressure</h4>
                  <p className="text-slate-400 text-[11px]">
                    <strong>Challenge:</strong> Preventing cascade database failure during 100x traffic spikes.
                  </p>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside text-[11px]">
                    <li>Decoupled ingestion from write storage using Kafka partition topics and dynamic workers.</li>
                    <li>Integrated token bucket rate limiters in Redis for client tier prioritization.</li>
                    <li>Eliminated all dropped transactions during peak load events.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <h4 className="font-bold text-emerald-400 text-sm">Local-First AI Pipeline</h4>
                  <p className="text-slate-400 text-[11px]">
                    <strong>Challenge:</strong> Autonomous resume and dossier analysis with zero third-party data egress.
                  </p>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside text-[11px]">
                    <li>Integrated local Ollama/Llama 3.2 3B model with structured Pydantic schema validation.</li>
                    <li>Achieved sub-400ms inference time with 100% data isolation and zero API costs.</li>
                    <li>Deterministic fallbacks ensure reliable operation even during system disconnects.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {currentPitchSlide === 3 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="space-y-1">
                <span className="px-2.5 py-1 rounded-full bg-violet-500/10 border border-violet-500/30 text-violet-300 text-xs font-semibold uppercase tracking-wider">
                  Slide 4 / 5 • Execution Plan
                </span>
                <h2 className="text-2xl font-extrabold text-white">
                  30-60-90 Day High-Impact Onboarding Roadmap
                </h2>
                <p className="text-xs text-slate-400">
                  Structured execution ensuring rapid time-to-value from Day 1.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-xs font-mono font-bold text-indigo-400 uppercase">Days 1 – 30</div>
                  <h4 className="text-white font-bold text-sm">Discovery & Architectural Audit</h4>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside text-[11px]">
                    <li>Audit backend topologies, latency bottlenecks, and telemetry pipelines.</li>
                    <li>Analyze incident post-mortems to identify critical failure modes.</li>
                    <li>Ship first high-leverage production bug fix or optimization within Week 2.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-xs font-mono font-bold text-emerald-400 uppercase">Days 31 – 60</div>
                  <h4 className="text-white font-bold text-sm">Resiliency & Scalability Hardening</h4>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside text-[11px]">
                    <li>Implement circuit breakers, connection pooling, and dead-letter queues on critical paths.</li>
                    <li>Target 30%+ P99 latency reduction across high-volume API endpoints.</li>
                    <li>Collaborate with product and infrastructure teams on quarterly RFC roadmaps.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-xs font-mono font-bold text-amber-400 uppercase">Days 61 – 90</div>
                  <h4 className="text-white font-bold text-sm">Platform Acceleration & Autonomy</h4>
                  <ul className="space-y-1 text-slate-300 list-disc list-inside text-[11px]">
                    <li>Deliver major architectural milestone (e.g. streaming ingestion upgrade).</li>
                    <li>Establish architectural decision record (ADR) framework and lead technical design sessions.</li>
                    <li>Multiply team throughput by unblocking peers and driving technical excellence.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {currentPitchSlide === 4 && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="space-y-1">
                <span className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold uppercase tracking-wider">
                  Slide 5 / 5 • The Senior Leadership Multiplier
                </span>
                <h2 className="text-2xl font-extrabold text-white">
                  Why Adam Blansett: Immediate Strategic Value
                </h2>
                <p className="text-xs text-slate-400">
                  Staff-level engineering partnership that mitigates technical risk and accelerates delivery.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <h4 className="text-white font-bold text-sm">Immediate Zero-Ramp Velocity</h4>
                  <p className="text-slate-300 leading-relaxed">
                    10+ years of battle-tested experience across Python, distributed messaging, and databases means zero
                    ramp-up time on architectural patterns, edge cases, and high-concurrency debugging.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <h4 className="text-white font-bold text-sm">Architectural Risk Mitigation</h4>
                  <p className="text-slate-300 leading-relaxed">
                    Prevent costly architectural missteps before they hit production. Proven track record in
                    zero-downtime migrations and fault tolerance protects customer trust and uptime SLAs.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <h4 className="text-white font-bold text-sm">Force Multiplier for Senior Peers</h4>
                  <p className="text-slate-300 leading-relaxed">
                    Elevates team technical standards through structured design reviews, pragmatic engineering tradeoff
                    analysis, and hands-on mentorship that accelerates the entire organization.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                  <h4 className="text-white font-bold text-sm">Candidate Information & Alignment</h4>
                  <div className="text-slate-300 space-y-0.5 font-mono text-[11px]">
                    <div>
                      Email: <strong className="text-white">adamblansett@gmail.com</strong>
                    </div>
                    <div>
                      Portfolio: <strong className="text-indigo-400">adamblansett.dev</strong>
                    </div>
                    <div>
                      GitHub: <strong className="text-indigo-400">github.com/adamblansett</strong>
                    </div>
                    <div>
                      Floor: <strong className="text-emerald-400">$185k+ base (100% remote, US Citizen)</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Presentation Controls Footer */}
        <div className="border-t border-slate-800 pt-4 flex items-center justify-between">
          <button
            onClick={() => setCurrentPitchSlide((s) => Math.max(0, s - 1))}
            disabled={currentPitchSlide === 0}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-white text-xs font-semibold flex items-center gap-1 transition"
          >
            <ChevronLeft className="w-4 h-4" /> Previous Slide
          </button>

          <div className="flex items-center gap-2">
            {[0, 1, 2, 3, 4].map((idx) => (
              <button
                key={idx}
                onClick={() => setCurrentPitchSlide(idx)}
                className={`w-3 h-3 rounded-full transition-all ${
                  currentPitchSlide === idx ? 'bg-amber-400 w-6' : 'bg-slate-700 hover:bg-slate-600'
                }`}
                title={`Jump to Slide ${idx + 1}`}
              />
            ))}
          </div>

          <button
            onClick={() => setCurrentPitchSlide((s) => Math.min(4, s + 1))}
            disabled={currentPitchSlide === 4}
            className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-white text-xs font-semibold flex items-center gap-1 transition"
          >
            Next Slide <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
