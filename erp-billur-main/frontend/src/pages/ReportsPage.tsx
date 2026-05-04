import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

interface WorkerPerf {
  worker_id: string | null;
  worker_name: string | null;
  employee_code: string | null;
  position: string | null;
  to_stage: string;
  stage_name: string | null;
  event_count: number;
  total_qty: number;
}

interface ClientSummary {
  id: string;
  code: string;
  name: string;
  balance_uzs: number;
  total_orders: number;
  active_orders: number;
  total_pieces: number;
}

interface DailyProduction {
  day: string;
  to_stage: string;
  stage_name: string | null;
  event_count: number;
  qty: number;
}

type TabId = 'workers' | 'clients' | 'daily' | 'export';

function todayStr() { return new Date().toISOString().slice(0, 10); }
function nDaysAgo(n: number) {
  const d = new Date(); d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export default function ReportsPage() {
  const [tab, setTab] = useState<TabId>('export');

  return (
    <div className="p-6">
      <h1 className="text-xl font-extrabold mb-4">📊 Hisobotlar</h1>

      <div className="flex gap-1 mb-4 border-b border-slate-200">
        <Tab active={tab === 'export'}  onClick={() => setTab('export')}>📥 Excel eksport</Tab>
        <Tab active={tab === 'workers'} onClick={() => setTab('workers')}>👷 Ishchilar</Tab>
        <Tab active={tab === 'clients'} onClick={() => setTab('clients')}>🏢 Klientlar</Tab>
        <Tab active={tab === 'daily'}   onClick={() => setTab('daily')}>📅 Kunlik</Tab>
      </div>

      {tab === 'export'  && <ExportTab />}
      {tab === 'workers' && <WorkersTab />}
      {tab === 'clients' && <ClientsTab />}
      {tab === 'daily'   && <DailyTab />}
    </div>
  );
}

function ExportTab() {
  const [since, setSince] = useState(nDaysAgo(30));
  const [until, setUntil] = useState(todayStr());

  const downloadExcel = async (path: string, name: string) => {
    try {
      const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
      const url = `${apiUrl}${path}?since=${since}&until=${until}`;
      const token = localStorage.getItem('token');
      const headers: Record<string, string> = {};
      if (token) headers['x-session-token'] = token;

      const r = await fetch(url, { credentials: 'include', headers });
      if (!r.ok) {
        const errText = await r.text();
        alert("Yuklab olib bo'lmadi: " + errText);
        return;
      }
      const blob = await r.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e: any) {
      alert('Xato: ' + (e?.message || e));
    }
  };

  return (
    <div className="space-y-4">
      <div className="card">
        <h2 className="text-sm font-bold mb-3">Sana oraligi</h2>
        <div className="grid grid-cols-2 gap-3 max-w-md">
          <div>
            <label className="label">Boshlanish</label>
            <input type="date" className="input" value={since}
                   onChange={e => setSince(e.target.value)} />
          </div>
          <div>
            <label className="label">Tugash</label>
            <input type="date" className="input" value={until}
                   onChange={e => setUntil(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <div className="text-3xl mb-2">📋</div>
          <h3 className="font-bold">Zakazlar</h3>
          <p className="text-xs text-slate-500 mb-3">
            Hamma zakazlar (status, klient, soni). Sana oraligi qo'llanmaydi.
          </p>
          <button
            onClick={() => downloadExcel('/api/reports/export/orders', `orders-${todayStr()}.xlsx`)}
            className="btn btn-primary w-full text-sm"
          >📥 Yuklab olish</button>
        </div>

        <div className="card">
          <div className="text-3xl mb-2">🏭</div>
          <h3 className="font-bold">Production events</h3>
          <p className="text-xs text-slate-500 mb-3">
            Bosqichlar bo'yicha hodisalar. Tanlangan oraliqdagi.
          </p>
          <button
            onClick={() => downloadExcel('/api/reports/export/production', `production-${todayStr()}.xlsx`)}
            className="btn btn-primary w-full text-sm"
          >📥 Yuklab olish</button>
        </div>

        <div className="card">
          <div className="text-3xl mb-2">👷</div>
          <h3 className="font-bold">Ishchilar</h3>
          <p className="text-xs text-slate-500 mb-3">
            Ishchilar va ularning umumiy ish hajmi.
          </p>
          <button
            onClick={() => downloadExcel('/api/reports/export/workers', `workers-${todayStr()}.xlsx`)}
            className="btn btn-primary w-full text-sm"
          >📥 Yuklab olish</button>
        </div>
      </div>
    </div>
  );
}

function WorkersTab() {
  const [since, setSince] = useState(nDaysAgo(30));

  const { data, isLoading } = useQuery<WorkerPerf[]>({
    queryKey: ['reports', 'workers', since],
    queryFn: () => api.get(`/api/reports/worker-performance?since=${since}`)
  });

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <label className="text-sm text-slate-600">Sana:</label>
        <input type="date" className="input max-w-xs text-sm" value={since}
               onChange={e => setSince(e.target.value)} />
      </div>

      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">Ma'lumot yo'q</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Ishchi</th>
                <th className="text-left py-2 px-2">Tabel</th>
                <th className="text-left py-2 px-2">Bosqich</th>
                <th className="text-right py-2 px-2">Events</th>
                <th className="text-right py-2 px-2">Jami soni</th>
              </tr>
            </thead>
            <tbody>
              {data.map((w, i) => (
                <tr key={i} className="border-b border-slate-100">
                  <td className="py-2 px-2 font-semibold">{w.worker_name || '—'}</td>
                  <td className="py-2 px-2 font-mono text-xs">{w.employee_code || '—'}</td>
                  <td className="py-2 px-2">
                    <span className="badge bg-blue-100 text-blue-800">
                      {w.stage_name || w.to_stage}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-right font-mono">{w.event_count}</td>
                  <td className="py-2 px-2 text-right font-mono font-bold">{w.total_qty}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function ClientsTab() {
  const { data, isLoading } = useQuery<ClientSummary[]>({
    queryKey: ['reports', 'clients'],
    queryFn: () => api.get('/api/reports/clients-summary')
  });

  return (
    <div className="card">
      {isLoading ? (
        <div className="text-slate-400">Yuklanmoqda...</div>
      ) : !data?.length ? (
        <div className="text-center text-slate-400 py-10">Klient yo'q</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
              <th className="text-left py-2 px-2">Kod</th>
              <th className="text-left py-2 px-2">Klient</th>
              <th className="text-right py-2 px-2">Jami zakaz</th>
              <th className="text-right py-2 px-2">Faol</th>
              <th className="text-right py-2 px-2">Mahsulot</th>
              <th className="text-right py-2 px-2">Balans (UZS)</th>
            </tr>
          </thead>
          <tbody>
            {data.map(c => (
              <tr key={c.id} className="border-b border-slate-100">
                <td className="py-2 px-2 font-mono text-xs">{c.code}</td>
                <td className="py-2 px-2 font-semibold">{c.name}</td>
                <td className="py-2 px-2 text-right font-mono">{c.total_orders}</td>
                <td className="py-2 px-2 text-right font-mono text-amber-700">{c.active_orders}</td>
                <td className="py-2 px-2 text-right font-mono">{c.total_pieces}</td>
                <td className={
                  'py-2 px-2 text-right font-mono ' +
                  (Number(c.balance_uzs) > 0 ? 'text-green-700' :
                   Number(c.balance_uzs) < 0 ? 'text-red-700' : 'text-slate-500')
                }>{Number(c.balance_uzs).toLocaleString('en')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function DailyTab() {
  const [since, setSince] = useState(nDaysAgo(7));

  const { data, isLoading } = useQuery<DailyProduction[]>({
    queryKey: ['reports', 'daily', since],
    queryFn: () => api.get(`/api/reports/daily-production?since=${since}`)
  });

  const grouped = new Map<string, DailyProduction[]>();
  for (const r of data || []) {
    const day = String(r.day).slice(0, 10);
    if (!grouped.has(day)) grouped.set(day, []);
    grouped.get(day)!.push(r);
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <label className="text-sm text-slate-600">Sana:</label>
        <input type="date" className="input max-w-xs text-sm" value={since}
               onChange={e => setSince(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="text-slate-400">Yuklanmoqda...</div>
      ) : grouped.size === 0 ? (
        <div className="card text-center text-slate-400 py-10">Ma'lumot yo'q</div>
      ) : (
        <div className="space-y-3">
          {[...grouped.entries()].map(([day, rows]) => (
            <div key={day} className="card">
              <div className="font-bold mb-2">📅 {day}</div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-slate-500 uppercase">
                    <th className="text-left py-1">Bosqich</th>
                    <th className="text-right py-1">Events</th>
                    <th className="text-right py-1">Soni</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="py-1.5">
                        <span className="badge bg-green-100 text-green-800">
                          {r.stage_name || r.to_stage}
                        </span>
                      </td>
                      <td className="py-1.5 text-right font-mono text-slate-500">{r.event_count}</td>
                      <td className="py-1.5 text-right font-mono font-bold">{r.qty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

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
