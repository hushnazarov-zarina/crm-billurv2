import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { useAuth } from '../store/auth';

interface Stage { id: string; name_uz: string; sort_order: number; }

interface ScanRow {
  id: number;
  scanned_at: string;
  worker_id: string;
  worker_name: string;
  employee_code: string;
  stage: string | null;
  stage_name: string | null;
  qty: number | null;
  scan_type: string;
  is_suspicious: boolean;
  suspicious_reason: string | null;
  approved_by: string | null;
  order_item_id: string | null;
  order_code: string | null;
  order_type: string | null;
}

interface BadgeWorker {
  worker_id: string;
  employee_code: string;
  full_name: string;
  position: string;
  default_stage: string | null;
  default_stage_name: string | null;
}

export default function QrPage() {
  const { hasPermission } = useAuth();
  const qc = useQueryClient();

  // Active worker — set after a successful "lookup" of their badge token
  const [worker, setWorker] = useState<BadgeWorker | null>(null);
  const [workerToken, setWorkerToken] = useState<string>('');
  const [tab, setTab] = useState<'scan' | 'history' | 'suspicious'>('scan');

  const { data: stages } = useQuery<Stage[]>({
    queryKey: ['stages'],
    queryFn: () => api.get('/api/master/stages')
  });

  const lookup = useMutation({
    mutationFn: (token: string) => api.post<BadgeWorker>('/api/qr/lookup', { token }),
    onSuccess: (w) => setWorker(w),
    onError: (e: any) => alert(`Badge xatosi: ${e.message}`)
  });

  const recentScans = useQuery<ScanRow[]>({
    queryKey: ['qr', 'scans', worker?.worker_id],
    queryFn: () => api.get(`/api/qr/scans?worker_id=${worker!.worker_id}`),
    enabled: !!worker,
    refetchInterval: 5000
  });

  const suspiciousScans = useQuery<ScanRow[]>({
    queryKey: ['qr', 'scans', 'suspicious'],
    queryFn: () => api.get('/api/qr/scans?suspicious=true'),
    enabled: tab === 'suspicious' && hasPermission('qr.approve')
  });

  const handleBadge = (e: React.FormEvent) => {
    e.preventDefault();
    const t = workerToken.trim();
    if (!t) return;
    lookup.mutate(t);
  };

  const logout = () => {
    setWorker(null);
    setWorkerToken('');
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-extrabold">📲 QR Scan</h1>
        {worker && (
          <button onClick={logout} className="btn btn-ghost text-xs">
            🚪 Sessiyani tugatish
          </button>
        )}
      </div>

      {/* Top bar: tabs */}
      <div className="flex gap-1 mb-4 border-b border-slate-200">
        <Tab active={tab === 'scan'}       onClick={() => setTab('scan')}>📲 Scan</Tab>
        <Tab active={tab === 'history'}    onClick={() => setTab('history')}>📜 Tarix</Tab>
        {hasPermission('qr.approve') && (
          <Tab active={tab === 'suspicious'} onClick={() => setTab('suspicious')}>
            ⚠️ Shubhali
            {!!suspiciousScans.data?.length && (
              <span className="ml-1.5 badge bg-red-100 text-red-700">
                {suspiciousScans.data.length}
              </span>
            )}
          </Tab>
        )}
      </div>

      {tab === 'scan' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            {!worker ? (
              <div className="card">
                <h2 className="text-sm font-bold text-slate-700 uppercase mb-3">
                  1️⃣ Ishchi badge'ini scan qiling
                </h2>
                <form onSubmit={handleBadge} className="space-y-3">
                  <input
                    autoFocus
                    className="input font-mono text-sm"
                    value={workerToken}
                    onChange={e => setWorkerToken(e.target.value)}
                    placeholder="Ishchining QR tokenini bu yerga..."
                  />
                  <button
                    type="submit"
                    disabled={!workerToken.trim() || lookup.isPending}
                    className="btn btn-primary w-full"
                  >
                    {lookup.isPending ? 'Tekshirilmoqda...' : '🔓 Sessiyani ochish'}
                  </button>
                </form>
                <p className="text-xs text-slate-500 mt-3">
                  Skaner qurilmasidan QR'ni o'qing yoki tokenni qo'lda kiriting.
                  Sessiya badge yopilguncha davom etadi.
                </p>
              </div>
            ) : (
              <ScanForm
                worker={worker}
                workerToken={workerToken}
                stages={stages ?? []}
                onScanned={() => qc.invalidateQueries({ queryKey: ['qr', 'scans'] })}
              />
            )}
          </div>

          {/* Right rail */}
          <div className="space-y-4">
            {worker && (
              <div className="card border-l-4 border-green-500">
                <div className="text-xs text-slate-500 uppercase font-semibold">Aktiv ishchi</div>
                <div className="text-lg font-bold mt-1">{worker.full_name}</div>
                <div className="text-xs font-mono text-slate-600">{worker.employee_code}</div>
                {worker.default_stage_name && (
                  <div className="mt-2 text-xs">
                    <span className="text-slate-500">Bosqich:</span>{' '}
                    <span className="badge bg-slate-100 text-slate-700">
                      {worker.default_stage_name}
                    </span>
                  </div>
                )}
              </div>
            )}

            {worker && (
              <div className="card">
                <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">
                  Bu sessiyadagi scanlar
                </h3>
                {recentScans.isLoading ? (
                  <div className="text-xs text-slate-400">Yuklanmoqda...</div>
                ) : !recentScans.data?.length ? (
                  <div className="text-xs text-slate-400">Hali scan yo'q</div>
                ) : (
                  <ul className="space-y-2">
                    {recentScans.data.slice(0, 8).map(s => (
                      <ScanLine key={s.id} scan={s} />
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'history' && <HistoryTab />}
      {tab === 'suspicious' && hasPermission('qr.approve') && <SuspiciousTab />}
    </div>
  );
}

// ── Scan form (after badge auth) ────────────────────────────────────────
function ScanForm({
  worker, workerToken, stages, onScanned,
}: {
  worker: BadgeWorker;
  workerToken: string;
  stages: Stage[];
  onScanned: () => void;
}) {
  const [stage, setStage] = useState<string>(worker.default_stage ?? '');
  const [orderItemId, setOrderItemId] = useState('');
  const [qty, setQty] = useState('1');
  const [lastResult, setLastResult] = useState<{ ok: boolean; msg: string; suspicious?: boolean } | null>(null);
  const itemInputRef = useRef<HTMLInputElement>(null);

  const mut = useMutation({
    mutationFn: () => api.post('/api/qr/scan', {
      token: workerToken,
      stage,
      order_item_id: orderItemId.trim(),
      qty: parseInt(qty, 10),
      scan_type: 'stage_advance'
    }),
    onSuccess: (r: any) => {
      setLastResult({
        ok: true,
        msg: r.is_suspicious
          ? `⚠️ Yozildi, lekin shubhali: ${r.suspicious_reason}`
          : `✓ Scan qilindi (${qty} dona, ${stages.find(s => s.id === stage)?.name_uz})`,
        suspicious: r.is_suspicious
      });
      setOrderItemId('');
      setQty('1');
      onScanned();
      setTimeout(() => itemInputRef.current?.focus(), 100);
    },
    onError: (e: any) => setLastResult({ ok: false, msg: `❌ ${e.message}` })
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stage || !orderItemId.trim() || !qty) return;
    setLastResult(null);
    mut.mutate();
  };

  return (
    <div className="card">
      <h2 className="text-sm font-bold text-slate-700 uppercase mb-3">
        2️⃣ Mahsulotni scan qiling
      </h2>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className="label">Bosqich *</label>
          <select
            className="input"
            value={stage}
            onChange={e => setStage(e.target.value)}
          >
            <option value="">— tanlang —</option>
            {stages.map(s => (
              <option key={s.id} value={s.id}>{s.name_uz}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Order item ID *</label>
          <input
            ref={itemInputRef}
            autoFocus
            className="input font-mono text-sm"
            value={orderItemId}
            onChange={e => setOrderItemId(e.target.value)}
            placeholder="UUID yoki SET kod (Phase 3'da kengaytiriladi)"
          />
          <div className="text-xs text-slate-400 mt-1">
            Hozircha order_items.id (UUID) kiriting. Phase 3'da SET-kod va box-kod scan qilinadi.
          </div>
        </div>

        <div>
          <label className="label">Soni *</label>
          <input
            type="number"
            min={1}
            max={100000}
            className="input"
            value={qty}
            onChange={e => setQty(e.target.value)}
          />
        </div>

        {lastResult && (
          <div className={
            'p-3 rounded text-sm ' +
            (lastResult.ok && !lastResult.suspicious ? 'bg-green-50 text-green-800' :
             lastResult.suspicious ? 'bg-amber-50 text-amber-800' :
             'bg-red-50 text-red-700')
          }>
            {lastResult.msg}
          </div>
        )}

        <button
          type="submit"
          disabled={!stage || !orderItemId.trim() || !qty || mut.isPending}
          className="btn btn-primary w-full"
        >
          {mut.isPending ? 'Yozilmoqda...' : '✓ Scan'}
        </button>
      </form>
    </div>
  );
}

// ── History tab ─────────────────────────────────────────────────────────
function HistoryTab() {
  const [filterStage, setFilterStage] = useState<string>('');

  const { data: stages } = useQuery<Stage[]>({
    queryKey: ['stages'],
    queryFn: () => api.get('/api/master/stages')
  });

  const { data, isLoading } = useQuery<ScanRow[]>({
    queryKey: ['qr', 'scans', 'all', filterStage],
    queryFn: () => api.get(`/api/qr/scans${filterStage ? `?stage=${filterStage}` : ''}`)
  });

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-bold text-slate-700 uppercase">Oxirgi 200 scan</h2>
        <select
          className="input max-w-xs text-sm"
          value={filterStage}
          onChange={e => setFilterStage(e.target.value)}
        >
          <option value="">Barcha bosqichlar</option>
          {stages?.map(s => (
            <option key={s.id} value={s.id}>{s.name_uz}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="text-slate-400 text-sm">Yuklanmoqda...</div>
      ) : !data?.length ? (
        <div className="text-slate-400 text-sm py-6 text-center">Scan yo'q</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
              <th className="text-left py-2 px-2">Vaqt</th>
              <th className="text-left py-2 px-2">Ishchi</th>
              <th className="text-left py-2 px-2">Bosqich</th>
              <th className="text-left py-2 px-2">Zakaz</th>
              <th className="text-right py-2 px-2">Soni</th>
              <th className="text-center py-2 px-2"></th>
            </tr>
          </thead>
          <tbody>
            {data.map(s => (
              <tr key={s.id} className="border-b border-slate-100">
                <td className="py-2 px-2 text-xs text-slate-500 whitespace-nowrap">
                  {new Date(s.scanned_at).toLocaleString('uz-UZ', { hour12: false })}
                </td>
                <td className="py-2 px-2">
                  <div className="font-medium">{s.worker_name}</div>
                  <div className="text-xs font-mono text-slate-400">{s.employee_code}</div>
                </td>
                <td className="py-2 px-2 text-slate-600">{s.stage_name || '—'}</td>
                <td className="py-2 px-2 font-mono text-xs">{s.order_code || '—'}</td>
                <td className="py-2 px-2 text-right font-mono">{s.qty ?? '—'}</td>
                <td className="py-2 px-2 text-center">
                  {s.is_suspicious && !s.approved_by && (
                    <span className="badge bg-red-100 text-red-700">⚠️</span>
                  )}
                  {s.approved_by && (
                    <span className="badge bg-blue-100 text-blue-700">✓</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

// ── Suspicious approval tab ─────────────────────────────────────────────
function SuspiciousTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<ScanRow[]>({
    queryKey: ['qr', 'scans', 'suspicious'],
    queryFn: () => api.get('/api/qr/scans?suspicious=true')
  });

  const approve = useMutation({
    mutationFn: (id: number) => api.post(`/api/qr/scans/${id}/approve`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['qr', 'scans'] })
  });

  return (
    <div className="card">
      <h2 className="text-sm font-bold text-slate-700 uppercase mb-3">Tasdiqlanishi kerak</h2>
      {isLoading ? (
        <div className="text-slate-400 text-sm">Yuklanmoqda...</div>
      ) : !data?.length ? (
        <div className="text-slate-400 text-sm py-6 text-center">
          🎉 Shubhali scan yo'q
        </div>
      ) : (
        <ul className="space-y-2">
          {data.map(s => (
            <li key={s.id} className="border border-slate-200 rounded-lg p-3 flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="text-sm">
                  <strong>{s.worker_name}</strong>{' '}
                  <span className="text-slate-400 font-mono text-xs">{s.employee_code}</span>
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {s.stage_name} · {s.qty} dona ·{' '}
                  <span className="font-mono">{s.order_code || '—'}</span>
                </div>
                <div className="text-xs text-amber-700 mt-1">⚠️ {s.suspicious_reason}</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {new Date(s.scanned_at).toLocaleString('uz-UZ', { hour12: false })}
                </div>
              </div>
              <button
                onClick={() => {
                  if (confirm("Scan'ni tasdiqlaysizmi? Bu auditda yoziladi.")) {
                    approve.mutate(s.id);
                  }
                }}
                className="btn btn-primary text-xs"
                disabled={approve.isPending}
              >
                ✓ Tasdiqlash
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Small helpers ───────────────────────────────────────────────────────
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

function ScanLine({ scan }: { scan: ScanRow }) {
  return (
    <li className="text-xs border-l-2 border-slate-200 pl-2">
      <div className="flex items-center gap-1.5">
        {scan.is_suspicious && !scan.approved_by && <span>⚠️</span>}
        <span className="font-mono text-slate-500">
          {new Date(scan.scanned_at).toLocaleTimeString('uz-UZ', { hour12: false })}
        </span>
      </div>
      <div className="text-slate-700">
        {scan.stage_name || '—'} · <span className="font-semibold">{scan.qty ?? '—'}</span>
        {scan.order_code && <span className="text-slate-400"> · {scan.order_code}</span>}
      </div>
    </li>
  );
}
