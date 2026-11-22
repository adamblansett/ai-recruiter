import React, { useState } from 'react';
import { Network, Sparkles, X } from 'lucide-react';

interface TechStackGraphModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type StackCompanyScope = 'all' | 'Anthropic' | 'Datadog' | 'Stripe' | 'Figma' | 'Scale AI' | 'Cloudflare';

export const TechStackGraphModal: React.FC<TechStackGraphModalProps> = ({ isOpen, onClose }) => {
  const [selectedStackCompany, setSelectedStackCompany] = useState<StackCompanyScope>('all');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Network className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Company Engineering Stack & Architecture Alignment Graph
              </h3>
              <p className="text-xs text-slate-400">
                Visual topology mapping Adam Blansett’s 10+ years backend expertise directly to target company
                production architectures
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close Tech Stack Graph Modal"
            className="text-slate-500 hover:text-white transition p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Target Company Selector Pills */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3 flex-wrap text-xs">
          <span className="font-semibold text-slate-400">Select Architecture Scope:</span>
          {(['all', 'Anthropic', 'Datadog', 'Stripe', 'Figma', 'Scale AI', 'Cloudflare'] as const).map(
            (comp) => (
              <button
                key={comp}
                onClick={() => setSelectedStackCompany(comp)}
                className={`px-3 py-1 rounded-lg font-semibold transition ${
                  selectedStackCompany === comp
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {comp === 'all' ? '🌐 All Ecosystem' : comp}
              </button>
            )
          )}
        </div>

        {/* Alignment Spotlight Card */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-1">
            <span className="font-bold text-white text-sm">
              {selectedStackCompany === 'all'
                ? 'Unified Target Tech Alignment'
                : `${selectedStackCompany} Architectural Focus`}
            </span>
            <p className="text-slate-400 leading-relaxed">
              {selectedStackCompany === 'Anthropic' &&
                'Model serving inference latency reduction, GPU batch scheduling, and robust Python prompt harness guardrails.'}
              {selectedStackCompany === 'Datadog' &&
                'High-throughput event stream telemetry ingestion, sub-millisecond API response budgets, and PgBouncer/Postgres scaling.'}
              {selectedStackCompany === 'Stripe' &&
                'Global distributed ledger consistency, idempotency key guarantees, and zero-downtime database schema migrations.'}
              {selectedStackCompany === 'Figma' &&
                'Real-time WebSocket multiplayer synchronization, distributed state machines, and microservice resilience.'}
              {selectedStackCompany === 'Scale AI' &&
                'High-concurrency batch worker pools, Celery queue isolation, and LLM RLHF human-in-the-loop task routing.'}
              {selectedStackCompany === 'Cloudflare' &&
                'Edge compute runtime proxying, distributed KV caching, and zero-trust authentication authorization gates.'}
              {selectedStackCompany === 'all' &&
                'Cross-cutting synergy across high-throughput distributed backends, asynchronous messaging, and enterprise AI orchestration.'}
            </p>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
            <div className="text-right">
              <span className="text-[10px] uppercase font-mono text-slate-500 block">Candidate Fit</span>
              <span className="text-lg font-black text-emerald-400 font-mono">
                {selectedStackCompany === 'Anthropic'
                  ? '98%'
                  : selectedStackCompany === 'Datadog'
                  ? '96%'
                  : selectedStackCompany === 'Stripe'
                  ? '95%'
                  : selectedStackCompany === 'Scale AI'
                  ? '97%'
                  : '95%'}
              </span>
            </div>
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold text-xs">
              ✓
            </div>
          </div>
        </div>

        {/* 6 Architectural Layers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[
            {
              title: '1. Application & API Layer',
              badge: 'Core Match',
              items: ['FastAPI (Python 3.12)', 'Asyncio Event Loops', 'Pydantic v2', 'TypeScript', 'Node.js', 'REST / gRPC'],
            },
            {
              title: '2. Event Streaming & Tasks',
              badge: '10+ Yrs Scale',
              items: ['Apache Kafka', 'Celery Task Queues', 'Redis Pub/Sub', 'Dead-Letter Routing', 'Idempotency Keys'],
            },
            {
              title: '3. Persistence & Caching',
              badge: 'High Concurrency',
              items: ['PostgreSQL 16', 'PgBouncer Pooling', 'Redis Cache Cluster', 'Alembic Migrations', 'Query Profiling'],
            },
            {
              title: '4. AI / LLM Orchestration',
              badge: 'Provider-Neutral',
              items: ['Ollama (Llama 3.2 3B)', 'Structured JSON Outputs', 'Prompt Isolation', 'RAG & Vector Embeddings'],
            },
            {
              title: '5. Security & Authorization',
              badge: 'Zero-Trust',
              items: ['OAuth 2.0 / OIDC', 'JWT Authentication', 'HashiCorp Vault', 'Role-Based Access Control', 'Mutual TLS'],
            },
            {
              title: '6. Cloud & Infrastructure',
              badge: 'Production-Proven',
              items: ['Docker & Multi-Stage', 'Kubernetes', 'AWS (ECS, S3, RDS)', 'Terraform IaC', 'Linux Internals'],
            },
          ].map((layer) => (
            <div key={layer.title} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider">{layer.title}</span>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                  {layer.badge}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {layer.items.map((n) => (
                  <span
                    key={n}
                    className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px] font-mono text-indigo-300"
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Strategic Interview Talking Points */}
        <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-xs text-emerald-300 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="text-white font-semibold">Strategic Interview Positioning:</strong> Adam&apos;s
            combination of deep asynchronous Python/FastAPI microservices and zero-trust authentication allows
            immediate senior-level contributions without onboarding lag. Use the 10+ year track record in
            zero-downtime database migrations as a key differentiator during system design panels.
          </div>
        </div>
      </div>
    </div>
  );
};
