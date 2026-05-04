import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

interface Stage { id: string; name_uz: string; sort_order: number; }

interface ProdEvent {
  id: number;
  event_type: string;
  qty: number;
  occurred_at: string;
  to_stage: string;
  to_stage_name: string;
  from_stage: string | null;
  from_stage_name: string | null;
  order_id: string;
  order_code: string | null;
  order_type: string;
  order_item_id: string;
  model_code: string | null;
  color_name: string | null;
  size_code: string | null;
  worker_id: string | null;
  worker_name: string | null;
  employee_code: string | null;
  notes: string | null;
}

interface QueueRow {
  order_item_id: string;
  ordered_qty: number;
  in_qty: number;
  out_qty: number;
  remaining: number;
  order_id: string;
  order_code: string;
  order_type: string;
  deadline: string | null;
  priority: number;
  client_name: string;
  client_code: string;
  model_code: string | null;
  model_name: string | null;
  color_name: string | null;
  color_hex: string | null;
  size_code: string | null;
}

interface TodayRow {
  stage_id: string;
  stage_name: string;
  sort_order: number;
  event_count: number;
  qty: number;
  worker_count: number;
}

type TabId = 'feed' | 'queues' | 'today';

export default function ProductionPage() {
  const [tab, setTab] = useState<TabId>('today');

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold">🏭 Production</h1>
      </div>

      <div className="flex gap-1 mb-4 border-b border-slate-200">
        <Tab active={tab === 'today'}  onClick={() => setTab('today')}>📊 Bugun</Tab>
        <Tab active={tab === 'queues'} onClick={() => setTab('queues')}>📋 Bosqich navbati</Tab>
        <Tab active={tab === 'feed'}   onClick={() => setTab('feed')}>📜 Live feed</Tab>
      </div>

      {tab === 'today'  && <TodayTab />}
      {tab === 'queues' && <QueuesTab />}
      {tab === 'feed'   && <FeedTab />}
    </div>
  );
}

// ── Tab: Today's per-stage activity ───────────────────────────────────────
function TodayTab() {
  const { data, isLoading } = useQuery<TodayRow[]>({
    queryKey: ['production', 'today'],
    queryFn: () => api.get('/api/production/today'),
    refetchInterval: 5000
  });

  return (
    <div>
      <h2 className="text-xs font-bold text-slate-500 uppercase mb-3">
        Bugungi production (har 5 sek yangilanadi)
      </h2>
      {isLoading ? (
        <div className="text-slate-400">Yuklanmoqda...</div>
      ) : !data?.length ? (
        <div className="card text-center text-slate-400 py-10">
          Bugun hali events yo'q
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {data.map(s => (
            <div key={s.stage_id} className="card border-l-4 border-green-500">
              <div className="text-xs text-slate-500 uppercase font-semibold">
                {s.stage_name}
              </div>
              <div className="text-2xl font-extrabold mt-1">{s.qty}</div>
              <div className="text-xs text-slate-500 mt-1">
                {s.event_count} event · {s.worker_count} ishchi
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Tab: Per-stage in-flight queues ───────────────────────────────────────
function QueuesTab() {
  const { data: stages } = useQuery<Stage[]>({
    queryKey: ['stages'],
    queryFn: () => api.get('/api/master/stages')
  });

  const QUEUE_STAGES = ['cutting','printing','sewing','quality','ironing','packing','boxing'];
  const visibleStages = stages?.filter(s => QUEUE_STAGES.includes(s.id)) ?? [];

  const [stage, setStage] = useState<string>('cutting');

  return (
    <div>
      <div className="flex flex-wrap gap-1 mb-3">
        {visibleStages.map(s => (
          <button
            key={s.id}
            onClick={() => setStage(s.id)}
            className={
              'px-3 py-1.5 rounded-md text-sm font-semibold transition ' +
              (stage === s.id
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200')
            }
          >{s.name_uz}</button>
        ))}
      </div>
      <StageQueue stage={stage} />
    </div>
  );
}

function StageQueue({ stage }: { stage: string }) {
  const { data, isLoading } = useQuery<QueueRow[]>({
    queryKey: ['production', 'queue', stage],
    queryFn: () => api.get(`/api/production/stages/${stage}/queue`),
    refetchInterval: 10000
  });

  if (isLoading) return <div className="text-slate-400">Yuklanmoqda...</div>;
  if (!data?.length) {
    return (
      <div className="card text-center text-slate-400 py-10">
        Bu bosqichda kutayotgan ish yo'q
      </div>
    );
  }

  // Group by order
  const byOrder = new Map<string, QueueRow[]>();
  for (const r of data) {
    const key = r.order_id;
    if (!byOrder.has(key)) byOrder.set(key, []);
    byOrder.get(key)!.push(r);
  }

  return (
    <div className="space-y-4">
      {[...byOrder.entries()].map(([orderId, rows]) => {
        const total = rows.reduce((s, r) => s + r.remaining, 0);
        const head = rows[0];
        return (
          <div key={orderId} className="card">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="badge bg-slate-100 text-slate-700 uppercase">{head.order_type}</span>
                  <span className="font-mono text-sm font-semibold">{head.order_code || '—'}</span>
                  {head.priority > 0 && (
                    <span className="badge bg-red-100 text-red-700">⚡ priority {head.priority}</span>
                  )}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {head.client_name}
                  {head.deadline && (
                    <span className="ml-2">Deadline: <strong>{head.deadline}</strong></span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-extrabold">{total}</div>
                <div className="text-xs text-slate-500 uppercase">kutyapti</div>
              </div>
            </div>

            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-500 uppercase">
                  <th className="text-left py-1">Model</th>
                  <th className="text-left py-1">Rang</th>
                  <th className="text-left py-1">O'lcham</th>
                  <th className="text-right py-1">Buyurtma</th>
                  <th className="text-right py-1">Kirgan</th>
                  <th className="text-right py-1">Chiqgan</th>
                  <th className="text-right py-1">Qoldi</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.order_item_id} className="border-t border-slate-100">
                    <td className="py-1.5 font-mono text-xs">{r.model_code || '—'}</td>
                    <td className="py-1.5">
                      {r.color_hex && (
                        <span className="inline-block w-3 h-3 rounded-full mr-1.5 align-middle border border-slate-200"
                              style={{ background: r.color_hex }} />
                      )}
                      {r.color_name || '—'}
                    </td>
                    <td className="py-1.5 font-mono text-xs">{r.size_code || '—'}</td>
                    <td className="py-1.5 text-right font-mono text-slate-500">{r.ordered_qty}</td>
                    <td className="py-1.5 text-right font-mono">{r.in_qty}</td>
                    <td className="py-1.5 text-right font-mono text-slate-400">{r.out_qty}</td>
                    <td className="py-1.5 text-right font-mono font-bold">{r.remaining}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

// ── Tab: Live event feed ──────────────────────────────────────────────────
function FeedTab() {
  const [stageFilter, setStageFilter] = useState<string>('');

  const { data: stages } = useQuery<Stage[]>({
    queryKey: ['stages'],
    queryFn: () => api.get('/api/master/stages')
  });

  const { data, isLoading } = useQuery<ProdEvent[]>({
    queryKey: ['production', 'events', stageFilter],
    queryFn: () => api.get(
      `/api/production/events?limit=100${stageFilter ? `&stage=${stageFilter}` : ''}`
    ),
    refetchInterval: 3000
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs text-slate-500">Real-time · har 3 sek yangilanadi</div>
        <select
          className="input max-w-xs text-sm"
          value={stageFilter}
          onChange={e => setStageFilter(e.target.value)}
        >
          <option value="">Barcha bosqichlar</option>
          {stages?.map(s => (
            <option key={s.id} value={s.id}>{s.name_uz}</option>
          ))}
        </select>
      </div>

      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">Events yo'q</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Vaqt</th>
                <th className="text-left py-2 px-2">Bosqich</th>
                <th className="text-left py-2 px-2">Mahsulot</th>
                <th className="text-left py-2 px-2">Zakaz</th>
                <th className="text-right py-2 px-2">Soni</th>
                <th className="text-left py-2 px-2">Ishchi</th>
              </tr>
            </thead>
            <tbody>
              {data.map(e => (
                <tr key={e.id} className="border-b border-slate-100">
                  <td className="py-2 px-2 text-xs text-slate-500 whitespace-nowrap font-mono">
                    {new Date(e.occurred_at).toLocaleTimeString('uz-UZ', { hour12: false })}
                  </td>
                  <td className="py-2 px-2">
                    <span className="badge bg-green-100 text-green-800">
                      {e.to_stage_name || e.to_stage}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-xs">
                    <span className="font-mono">{e.model_code || '—'}</span>
                    {e.color_name && <span className="text-slate-500"> · {e.color_name}</span>}
                    {e.size_code  && <span className="text-slate-500"> · {e.size_code}</span>}
                  </td>
                  <td className="py-2 px-2 font-mono text-xs">{e.order_code || '—'}</td>
                  <td className="py-2 px-2 text-right font-mono font-bold">{e.qty}</td>
                  <td className="py-2 px-2">
                    {e.worker_name ? (
                      <>
                        <span className="text-slate-700">{e.worker_name}</span>
                        <span className="text-xs text-slate-400 font-mono ml-1">
                          {e.employee_code}
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-400 text-xs">manual</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────
function Tab({
  active, children, onClick,
}: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={
        'px-4 py-2 text-sm font-semibold border-b-2 -mb-px transition ' +
        (active
          ? 'border-primary text-primary-dark'
          : 'border-transparent text-slate-500 hover:text-slate-800')
      }
    >{children}</button>
  );
}
