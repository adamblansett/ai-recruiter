import React, { useState } from 'react';
import { Check, Copy, Cpu, Layers, X } from 'lucide-react';

interface SystemDesignWhiteboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type WhiteboardTemplate = 'ingestion_stream' | 'task_queue' | 'multi_region' | 'agentic_ai';

export const SystemDesignWhiteboardModal: React.FC<SystemDesignWhiteboardModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeWhiteboardTemplate, setActiveWhiteboardTemplate] =
    useState<WhiteboardTemplate>('ingestion_stream');
  const [selectedWhiteboardNode, setSelectedWhiteboardNode] = useState<string | null>('kafka');
  const [whiteboardCopied, setWhiteboardCopied] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl max-w-6xl w-full max-h-[94vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                Interactive Architecture System Design Whiteboard
              </h3>
              <p className="text-xs text-slate-400">
                Staff/Principal-level distributed architecture topologies tailored to Adam Blansett’s 10+ years
                backend expertise
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const blueprint = JSON.stringify(
                  {
                    template: activeWhiteboardTemplate,
                    selected_node: selectedWhiteboardNode,
                    candidate: 'Adam Blansett',
                    role: 'Staff / Principal Backend Architect',
                    timestamp: new Date().toISOString(),
                  },
                  null,
                  2
                );
                navigator.clipboard?.writeText(blueprint);
                setWhiteboardCopied(true);
                setTimeout(() => setWhiteboardCopied(false), 2000);
              }}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition border border-slate-700"
            >
              {whiteboardCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {whiteboardCopied ? 'Copied Blueprint' : 'Copy Blueprint'}
            </button>
            <button
              onClick={onClose}
              aria-label="Close System Design Whiteboard"
              className="text-slate-500 hover:text-white transition p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Template Selector Bar */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3 flex-wrap text-xs">
          <span className="font-semibold text-slate-400">Architecture Template:</span>
          <button
            onClick={() => {
              setActiveWhiteboardTemplate('ingestion_stream');
              setSelectedWhiteboardNode('kafka');
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeWhiteboardTemplate === 'ingestion_stream'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            ⚡ 150k/s Event Ingestion & DLQ
          </button>
          <button
            onClick={() => {
              setActiveWhiteboardTemplate('task_queue');
              setSelectedWhiteboardNode('celery');
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeWhiteboardTemplate === 'task_queue'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            🔄 Distributed Task Queue & Celery
          </button>
          <button
            onClick={() => {
              setActiveWhiteboardTemplate('multi_region');
              setSelectedWhiteboardNode('cdc');
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeWhiteboardTemplate === 'multi_region'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            🌐 Multi-Region Active-Active & CDC
          </button>
          <button
            onClick={() => {
              setActiveWhiteboardTemplate('agentic_ai');
              setSelectedWhiteboardNode('llm');
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition ${
              activeWhiteboardTemplate === 'agentic_ai'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            🤖 Local Agentic AI & Guardrails
          </button>
        </div>

        {/* Canvas Subtitle */}
        <div className="flex items-center justify-between text-xs px-2 text-slate-400 flex-wrap gap-2">
          <span>
            {activeWhiteboardTemplate === 'ingestion_stream' &&
              'Architecture: Edge Ingress -> Cloudflare WAF -> Kafka Topic (3x ISR) -> Worker Pods -> PostgreSQL 16 & S3 Dead-Letter'}
            {activeWhiteboardTemplate === 'task_queue' &&
              'Architecture: FastAPI Routes -> Redis Token Bucket Limiter -> Celery Async Pool -> Redis Cache & S3 Artifact Store'}
            {activeWhiteboardTemplate === 'multi_region' &&
              'Architecture: Route 53 Geo-DNS -> Dual-Region API Pods -> Debezium CDC Stream -> Read Replicas & Invalidation Pub/Sub'}
            {activeWhiteboardTemplate === 'agentic_ai' &&
              'Architecture: API Gateway -> Prompt Sanitizer -> pgvector Embedding Query -> Ollama Llama-3.2 -> Pydantic Schema Validator -> Affirmative Gate'}
          </span>
          <span className="text-[11px] text-cyan-400 font-mono">
            Click any component node to inspect technical SLA specifications
          </span>
        </div>

        {/* Visual Interactive SVG Topology Canvas */}
        <div className="bg-slate-950 rounded-2xl border border-slate-800 p-6 relative overflow-x-auto min-h-[300px]">
          <div className="min-w-[850px] relative">
            <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ minHeight: '260px' }}>
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#06b6d4" />
                </marker>
                <marker id="arrow-green" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#10b981" />
                </marker>
                <marker id="arrow-rose" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="#f43f5e" />
                </marker>
              </defs>

              {activeWhiteboardTemplate === 'ingestion_stream' && (
                <>
                  <path d="M 135 110 L 210 110" stroke="#06b6d4" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#arrow)" />
                  <text x="172" y="100" fill="#94a3b8" fontSize="10" textAnchor="middle" fontFamily="monospace">HTTPS/JSON</text>
                  <path d="M 330 110 L 405 110" stroke="#06b6d4" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#arrow)" />
                  <text x="367" y="100" fill="#94a3b8" fontSize="10" textAnchor="middle" fontFamily="monospace">mTLS Stream</text>
                  <path d="M 525 110 L 600 110" stroke="#06b6d4" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#arrow)" />
                  <text x="562" y="100" fill="#94a3b8" fontSize="10" textAnchor="middle" fontFamily="monospace">Batch Pull</text>
                  <path d="M 720 95 L 795 65" stroke="#10b981" strokeWidth="2" markerEnd="url(#arrow-green)" />
                  <text x="758" y="70" fill="#10b981" fontSize="10" textAnchor="middle" fontFamily="monospace">UPSERT (ACID)</text>
                  <path d="M 720 125 L 795 155" stroke="#f43f5e" strokeWidth="2" strokeDasharray="3,3" markerEnd="url(#arrow-rose)" />
                  <text x="758" y="150" fill="#f43f5e" fontSize="10" textAnchor="middle" fontFamily="monospace">Dead-Letter</text>
                </>
              )}

              {activeWhiteboardTemplate === 'task_queue' && (
                <>
                  <path d="M 135 110 L 210 110" stroke="#06b6d4" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#arrow)" />
                  <path d="M 330 110 L 405 110" stroke="#06b6d4" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#arrow)" />
                  <path d="M 525 110 L 600 110" stroke="#06b6d4" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#arrow)" />
                  <path d="M 720 95 L 795 65" stroke="#10b981" strokeWidth="2" markerEnd="url(#arrow-green)" />
                  <path d="M 720 125 L 795 155" stroke="#06b6d4" strokeWidth="2" markerEnd="url(#arrow)" />
                </>
              )}

              {activeWhiteboardTemplate === 'multi_region' && (
                <>
                  <path d="M 135 95 L 230 65" stroke="#06b6d4" strokeWidth="2" markerEnd="url(#arrow)" />
                  <path d="M 135 125 L 230 155" stroke="#06b6d4" strokeWidth="2" markerEnd="url(#arrow)" />
                  <path d="M 350 65 L 470 100" stroke="#10b981" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#arrow-green)" />
                  <path d="M 350 155 L 470 120" stroke="#06b6d4" strokeWidth="2" strokeDasharray="4,4" markerEnd="url(#arrow)" />
                  <path d="M 590 110 L 720 110" stroke="#a855f7" strokeWidth="2" markerEnd="url(#arrow)" />
                </>
              )}

              {activeWhiteboardTemplate === 'agentic_ai' && (
                <>
                  <path d="M 135 110 L 210 110" stroke="#06b6d4" strokeWidth="2" markerEnd="url(#arrow)" />
                  <path d="M 330 95 L 420 65" stroke="#06b6d4" strokeWidth="2" markerEnd="url(#arrow)" />
                  <path d="M 330 125 L 420 155" stroke="#10b981" strokeWidth="2" markerEnd="url(#arrow-green)" />
                  <path d="M 540 155 L 620 110" stroke="#a855f7" strokeWidth="2" markerEnd="url(#arrow)" />
                  <path d="M 740 110 L 800 110" stroke="#f43f5e" strokeWidth="2" markerEnd="url(#arrow-rose)" />
                </>
              )}
            </svg>

            <div className="flex items-center justify-between gap-4 py-8 relative z-10">
              {activeWhiteboardTemplate === 'ingestion_stream' && (
                <>
                  {[
                    { id: 'client', tag: 'Source', title: 'Ingest Clients', sub: '150k req/sec', activeCls: 'bg-indigo-600/30 border-indigo-400 ring-2 ring-indigo-500/50', tagCls: 'text-indigo-400' },
                    { id: 'edge', tag: 'Edge WAF', title: 'Cloudflare API', sub: '<15ms P99', activeCls: 'bg-cyan-600/30 border-cyan-400 ring-2 ring-cyan-500/50', tagCls: 'text-cyan-400' },
                    { id: 'kafka', tag: 'Broker', title: 'Kafka Topic', sub: '3x Replicated', activeCls: 'bg-violet-600/30 border-violet-400 ring-2 ring-violet-500/50', tagCls: 'text-violet-400' },
                    { id: 'worker', tag: 'Consumer', title: 'Batch Workers', sub: '64 Pods', activeCls: 'bg-emerald-600/30 border-emerald-400 ring-2 ring-emerald-500/50', tagCls: 'text-emerald-400' },
                  ].map((node) => (
                    <button
                      key={node.id}
                      onClick={() => setSelectedWhiteboardNode(node.id)}
                      className={`p-3.5 rounded-xl border text-left transition w-32 ${
                        selectedWhiteboardNode === node.id
                          ? node.activeCls
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className={`text-[10px] uppercase font-mono font-bold ${node.tagCls}`}>{node.tag}</div>
                      <div className="text-xs font-bold text-white mt-0.5">{node.title}</div>
                      <div className="text-[10px] text-slate-400 font-mono mt-1">{node.sub}</div>
                    </button>
                  ))}

                  <div className="flex flex-col gap-3">
                    <button
                      onClick={() => setSelectedWhiteboardNode('db')}
                      className={`p-3 rounded-xl border text-left transition w-32 ${
                        selectedWhiteboardNode === 'db'
                          ? 'bg-blue-600/30 border-blue-400 ring-2 ring-blue-500/50'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-[10px] text-blue-400 uppercase font-mono font-bold">Database</div>
                      <div className="text-xs font-bold text-white">PostgreSQL 16</div>
                      <div className="text-[10px] text-slate-400 font-mono">&lt;8ms P99</div>
                    </button>

                    <button
                      onClick={() => setSelectedWhiteboardNode('dlq')}
                      className={`p-3 rounded-xl border text-left transition w-32 ${
                        selectedWhiteboardNode === 'dlq'
                          ? 'bg-rose-600/30 border-rose-400 ring-2 ring-rose-500/50'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-[10px] text-rose-400 uppercase font-mono font-bold">Dead-Letter</div>
                      <div className="text-xs font-bold text-white">S3 DLQ Store</div>
                      <div className="text-[10px] text-slate-400 font-mono">Zero Loss</div>
                    </button>
                  </div>
                </>
              )}

              {activeWhiteboardTemplate === 'task_queue' && (
                <>
                  <button onClick={() => setSelectedWhiteboardNode('client')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                    <div className="text-[10px] text-indigo-400 uppercase font-mono font-bold">Ingress</div>
                    <div className="text-xs font-bold text-white">FastAPI Route</div>
                    <div className="text-[10px] text-slate-400 font-mono">Async I/O</div>
                  </button>
                  <button onClick={() => setSelectedWhiteboardNode('limiter')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                    <div className="text-[10px] text-amber-400 uppercase font-mono font-bold">Limiter</div>
                    <div className="text-xs font-bold text-white">Redis Bucket</div>
                    <div className="text-[10px] text-slate-400 font-mono">&lt;1ms check</div>
                  </button>
                  <button onClick={() => setSelectedWhiteboardNode('celery')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                    <div className="text-[10px] text-violet-400 uppercase font-mono font-bold">Task Queue</div>
                    <div className="text-xs font-bold text-white">Celery Pool</div>
                    <div className="text-[10px] text-slate-400 font-mono">10k tasks/sec</div>
                  </button>
                  <button onClick={() => setSelectedWhiteboardNode('workers')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                    <div className="text-[10px] text-emerald-400 uppercase font-mono font-bold">Compute</div>
                    <div className="text-xs font-bold text-white">ECS Fargate</div>
                    <div className="text-[10px] text-slate-400 font-mono">Auto-Scaling</div>
                  </button>
                  <div className="flex flex-col gap-3">
                    <button onClick={() => setSelectedWhiteboardNode('cache')} className="p-3 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                      <div className="text-[10px] text-cyan-400 uppercase font-mono font-bold">Cache</div>
                      <div className="text-xs font-bold text-white">Redis Cluster</div>
                    </button>
                    <button onClick={() => setSelectedWhiteboardNode('s3')} className="p-3 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                      <div className="text-[10px] text-blue-400 uppercase font-mono font-bold">Storage</div>
                      <div className="text-xs font-bold text-white">AWS S3 Artifacts</div>
                    </button>
                  </div>
                </>
              )}

              {activeWhiteboardTemplate === 'multi_region' && (
                <>
                  <button onClick={() => setSelectedWhiteboardNode('dns')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                    <div className="text-[10px] text-indigo-400 uppercase font-mono font-bold">Geo-DNS</div>
                    <div className="text-xs font-bold text-white">Route 53 Anycast</div>
                  </button>
                  <div className="flex flex-col gap-3">
                    <button onClick={() => setSelectedWhiteboardNode('region1')} className="p-3 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-36">
                      <div className="text-[10px] text-emerald-400 uppercase font-mono font-bold">Region 1</div>
                      <div className="text-xs font-bold text-white">US-East Primary</div>
                    </button>
                    <button onClick={() => setSelectedWhiteboardNode('region2')} className="p-3 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-36">
                      <div className="text-[10px] text-teal-400 uppercase font-mono font-bold">Region 2</div>
                      <div className="text-xs font-bold text-white">US-West Standby</div>
                    </button>
                  </div>
                  <button onClick={() => setSelectedWhiteboardNode('cdc')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-36">
                    <div className="text-[10px] text-violet-400 uppercase font-mono font-bold">Replication</div>
                    <div className="text-xs font-bold text-white">Debezium CDC</div>
                    <div className="text-[10px] text-slate-400 font-mono">&lt;60ms Lag</div>
                  </button>
                  <button onClick={() => setSelectedWhiteboardNode('cache')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                    <div className="text-[10px] text-cyan-400 uppercase font-mono font-bold">Pub/Sub</div>
                    <div className="text-xs font-bold text-white">Redis Invalidate</div>
                  </button>
                </>
              )}

              {activeWhiteboardTemplate === 'agentic_ai' && (
                <>
                  <button onClick={() => setSelectedWhiteboardNode('gateway')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                    <div className="text-[10px] text-indigo-400 uppercase font-mono font-bold">Gateway</div>
                    <div className="text-xs font-bold text-white">FastAPI Auth</div>
                  </button>
                  <button onClick={() => setSelectedWhiteboardNode('sanitizer')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                    <div className="text-[10px] text-amber-400 uppercase font-mono font-bold">Security</div>
                    <div className="text-xs font-bold text-white">Prompt Filter</div>
                  </button>
                  <div className="flex flex-col gap-3">
                    <button onClick={() => setSelectedWhiteboardNode('vector')} className="p-3 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-36">
                      <div className="text-[10px] text-cyan-400 uppercase font-mono font-bold">Vector RAG</div>
                      <div className="text-xs font-bold text-white">pgvector HNSW</div>
                    </button>
                    <button onClick={() => setSelectedWhiteboardNode('llm')} className="p-3 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-36">
                      <div className="text-[10px] text-emerald-400 uppercase font-mono font-bold">Local Model</div>
                      <div className="text-xs font-bold text-white">Llama 3.2 3B</div>
                    </button>
                  </div>
                  <button onClick={() => setSelectedWhiteboardNode('validator')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-36">
                    <div className="text-[10px] text-violet-400 uppercase font-mono font-bold">Schema</div>
                    <div className="text-xs font-bold text-white">Pydantic v2</div>
                  </button>
                  <button onClick={() => setSelectedWhiteboardNode('gate')} className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/90 text-left w-32">
                    <div className="text-[10px] text-rose-400 uppercase font-mono font-bold">Safety Gate</div>
                    <div className="text-xs font-bold text-white">Human Affirm</div>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Node Technical Inspector Card */}
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span className="font-bold text-white text-sm">
                Component Specification: {selectedWhiteboardNode?.toUpperCase() || 'KAFKA'}
              </span>
            </div>
            <span className="text-[11px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded">
              Staff Architecture SLA
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Throughput & Scale Target</span>
              <span className="text-white font-semibold mt-0.5 block">
                {selectedWhiteboardNode === 'kafka' && '300 MB/sec across 24 partition shards'}
                {selectedWhiteboardNode === 'worker' && '64 auto-scaled pods handling 50k msgs/sec'}
                {selectedWhiteboardNode === 'db' && '25,000 ACID writes/sec with PgBouncer'}
                {selectedWhiteboardNode === 'dlq' && 'Zero data loss; automatic S3 cold tier ingestion'}
                {selectedWhiteboardNode === 'edge' && '200k req/sec with edge token-bucket shedding'}
                {selectedWhiteboardNode === 'llm' && '85 tokens/sec local inference, sub-380ms TTFT'}
                {!['kafka', 'worker', 'db', 'dlq', 'edge', 'llm'].includes(selectedWhiteboardNode || '') &&
                  'Production-grade high-concurrency target'}
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-mono">Failure Mode & Resiliency</span>
              <span className="text-white font-semibold mt-0.5 block">
                {selectedWhiteboardNode === 'kafka' && 'ISR replication factor 3 with min.insync.replicas=2'}
                {selectedWhiteboardNode === 'worker' && 'Dead-letter routing on schema mismatch without halting'}
                {selectedWhiteboardNode === 'db' && 'Automated WAL streaming failover to hot standby <12s'}
                {selectedWhiteboardNode === 'dlq' && 'Encrypted immutable storage with PagerDuty alerts'}
                {selectedWhiteboardNode === 'edge' && 'Rate limiting circuit breaker & DNS fallback'}
                {selectedWhiteboardNode === 'llm' && 'Deterministic local rule fallback on timeout'}
                {!['kafka', 'worker', 'db', 'dlq', 'edge', 'llm'].includes(selectedWhiteboardNode || '') &&
                  'Circuit breaker & automated retry with jitter'}
              </span>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
              <span className="text-slate-400 block text-[10px] uppercase font-mono">P99 Latency SLA</span>
              <span className="text-cyan-400 font-mono font-bold mt-0.5 block">
                {selectedWhiteboardNode === 'kafka' && '< 4.5ms write latency'}
                {selectedWhiteboardNode === 'worker' && '< 40ms batch processing cycle'}
                {selectedWhiteboardNode === 'db' && '< 8ms indexed read/write P99'}
                {selectedWhiteboardNode === 'dlq' && 'Asynchronous replay on demand'}
                {selectedWhiteboardNode === 'edge' && '< 12ms edge proxy budget'}
                {selectedWhiteboardNode === 'llm' && '< 380ms first token response'}
                {!['kafka', 'worker', 'db', 'dlq', 'edge', 'llm'].includes(selectedWhiteboardNode || '') &&
                  '< 15ms target budget'}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-cyan-950/20 border border-cyan-500/20 text-xs text-cyan-300">
            <strong className="text-white font-semibold">Adam&apos;s Staff Interview Talking Point: </strong>
            {selectedWhiteboardNode === 'kafka' &&
              '"In my systems design work, I partition Kafka topics strictly by entity or tenant ID to ensure sequential integrity per customer while scaling horizontal consumer groups linearly without race conditions."'}
            {selectedWhiteboardNode === 'db' &&
              '"To prevent database connection exhaustion under 100x surges, I enforce PgBouncer in transaction mode and use partitioned time-series tables, keeping indexed lookups sub-millisecond even across 400M+ rows."'}
            {selectedWhiteboardNode === 'worker' &&
              '"Consumer workers must be strictly idempotent. I enforce unique idempotency keys in Redis with a 24-hour expiration window before committing transactions to the relational store."'}
            {selectedWhiteboardNode === 'dlq' &&
              '"A poison-pill payload should never bring down a streaming cluster. Routing corrupted payloads to an isolated dead-letter queue with structured metadata allows surgical reprocessing while normal traffic proceeds uninterrupted."'}
            {!['kafka', 'db', 'worker', 'dlq'].includes(selectedWhiteboardNode || '') &&
              '"Every component in this topology is designed with zero single points of failure, explicit timeouts, and circuit breakers to guarantee 99.99% system availability under production load."'}
          </div>
        </div>
      </div>
    </div>
  );
};
