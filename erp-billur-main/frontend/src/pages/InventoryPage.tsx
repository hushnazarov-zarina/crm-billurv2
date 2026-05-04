import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

interface Movement {
  id: string;
  occurred_at: string;
  movement_type: string;
  qty: number;
  warehouse_id: string;
  warehouse_name: string;
  model_code: string | null;
  color_name: string | null;
  size_code: string | null;
  material_code: string | null;
  material_name: string | null;
  user_name: string | null;
  notes: string | null;
}

interface GoodsBalance {
  warehouse_id: string;
  warehouse_name: string;
  model_code: string;
  model_name: string;
  color_name: string;
  size_code: string;
  balance: number;
}

interface Material {
  id: string;
  code: string;
  name: string;
  unit: string;
  current_stock: number;
  min_stock: number | null;
  is_low: boolean;
}

interface TodayRow {
  movement_type: string;
  event_count: number;
  total_qty: number;
}

interface Warehouse { id: string; name_uz: string; type: string; }

type TabId = 'today' | 'goods' | 'materials' | 'movements';

const TYPE_LABELS: Record<string, string> = {
  receipt: 'Kirim',
  issue: 'Chiqim',
  transfer: "O'tkazma",
  adjustment: 'Tuzatish',
  return: 'Qaytarish'
};

export default function InventoryPage() {
  const [tab, setTab] = useState<TabId>('today');
  return (
    <div className="p-6">
      <h1 className="text-xl font-extrabold mb-4">📦 Ombor</h1>
      <div className="flex gap-1 mb-4 border-b border-slate-200">
        <Tab active={tab === 'today'}     onClick={() => setTab('today')}>📊 Bugun</Tab>
        <Tab active={tab === 'goods'}     onClick={() => setTab('goods')}>👕 Tayyor mahsulot</Tab>
        <Tab active={tab === 'materials'} onClick={() => setTab('materials')}>🧵 Xom ashyo</Tab>
        <Tab active={tab === 'movements'} onClick={() => setTab('movements')}>📜 Harakatlar</Tab>
      </div>

      {tab === 'today'     && <TodayTab />}
      {tab === 'goods'     && <GoodsTab />}
      {tab === 'materials' && <MaterialsTab />}
      {tab === 'movements' && <MovementsTab />}
    </div>
  );
}

function TodayTab() {
  const { data, isLoading } = useQuery<TodayRow[]>({
    queryKey: ['inventory', 'today'],
    queryFn: () => api.get('/api/inventory/today'),
    refetchInterval: 10000
  });

  if (isLoading) return <div className="text-slate-400">Yuklanmoqda...</div>;
  if (!data?.length) {
    return <div className="card text-center text-slate-400 py-10">Bugun harakat yo'q</div>;
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {data.map(t => (
        <div key={t.movement_type} className="card border-l-4 border-blue-500">
          <div className="text-xs text-slate-500 uppercase font-semibold">
            {TYPE_LABELS[t.movement_type] || t.movement_type}
          </div>
          <div className="text-2xl font-extrabold mt-1">{t.total_qty}</div>
          <div className="text-xs text-slate-500 mt-1">{t.event_count} ta harakat</div>
        </div>
      ))}
    </div>
  );
}

function GoodsTab() {
  const { data: warehouses } = useQuery<Warehouse[]>({
    queryKey: ['warehouses'],
    queryFn: () => api.get('/api/master/warehouses')
  });
  const [whFilter, setWhFilter] = useState('');

  const { data, isLoading } = useQuery<GoodsBalance[]>({
    queryKey: ['inventory', 'balance', 'goods', whFilter],
    queryFn: () => api.get(`/api/inventory/balance/goods${whFilter ? `?warehouse_id=${whFilter}` : ''}`)
  });

  return (
    <div>
      <div className="flex items-center justify-end mb-3">
        <select className="input max-w-xs text-sm" value={whFilter}
                onChange={e => setWhFilter(e.target.value)}>
          <option value="">Barcha omborlar</option>
          {warehouses?.map(w => <option key={w.id} value={w.id}>{w.name_uz}</option>)}
        </select>
      </div>
      <div className="card">
        {isLoading ? (
          <div className="text-slate-400">Yuklanmoqda...</div>
        ) : !data?.length ? (
          <div className="text-center text-slate-400 py-10">Mahsulot yo'q</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
                <th className="text-left py-2 px-2">Ombor</th>
                <th className="text-left py-2 px-2">Model</th>
                <th className="text-left py-2 px-2">Rang</th>
                <th className="text-left py-2 px-2">O'lcham</th>
                <th className="text-right py-2 px-2">Soni</th>
              </tr>
            </thead>
            <tbody>
              {data.map((g, i) => (
                <tr key={i} className="border-b border-slate-100">
                  <td className="py-2 px-2 text-slate-600 text-xs">{g.warehouse_name}</td>
                  <td className="py-2 px-2 font-mono text-xs">{g.model_code}</td>
                  <td className="py-2 px-2">{g.color_name}</td>
                  <td className="py-2 px-2 font-mono text-xs">{g.size_code}</td>
                  <td className={
                    'py-2 px-2 text-right font-mono font-bold ' +
                    (g.balance < 0 ? 'text-red-700' : '')
                  }>{g.balance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function MaterialsTab() {
  const { data, isLoading } = useQuery<Material[]>({
    queryKey: ['inventory', 'materials'],
    queryFn: () => api.get('/api/inventory/materials')
  });
  return (
    <div className="card">
      {isLoading ? (
        <div className="text-slate-400">Yuklanmoqda...</div>
      ) : !data?.length ? (
        <div className="text-center text-slate-400 py-10">Xom ashyo yo'q</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
              <th className="text-left py-2 px-2">Kod</th>
              <th className="text-left py-2 px-2">Nom</th>
              <th className="text-left py-2 px-2">Birlik</th>
              <th className="text-right py-2 px-2">Hozirgi</th>
              <th className="text-right py-2 px-2">Min</th>
              <th className="text-center py-2 px-2">Holat</th>
            </tr>
          </thead>
          <tbody>
            {data.map(m => (
              <tr key={m.id} className="border-b border-slate-100">
                <td className="py-2 px-2 font-mono text-xs">{m.code}</td>
                <td className="py-2 px-2 font-semibold">{m.name}</td>
                <td className="py-2 px-2 text-slate-600">{m.unit}</td>
                <td className={
                  'py-2 px-2 text-right font-mono ' + (m.is_low ? 'text-red-700 font-bold' : '')
                }>{m.current_stock}</td>
                <td className="py-2 px-2 text-right font-mono text-slate-500">
                  {m.min_stock ?? '—'}
                </td>
                <td className="py-2 px-2 text-center">
                  {m.is_low
                    ? <span className="badge bg-red-100 text-red-700">⚠ Kam</span>
                    : <span className="badge bg-green-100 text-green-800">OK</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function MovementsTab() {
  const { data, isLoading } = useQuery<Movement[]>({
    queryKey: ['inventory', 'movements'],
    queryFn: () => api.get('/api/inventory/movements?limit=200')
  });
  return (
    <div className="card">
      {isLoading ? (
        <div className="text-slate-400">Yuklanmoqda...</div>
      ) : !data?.length ? (
        <div className="text-center text-slate-400 py-10">Harakat yo'q</div>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 uppercase border-b border-slate-200">
              <th className="text-left py-2 px-2">Vaqt</th>
              <th className="text-left py-2 px-2">Tur</th>
              <th className="text-left py-2 px-2">Ombor</th>
              <th className="text-left py-2 px-2">Mahsulot/Material</th>
              <th className="text-right py-2 px-2">Soni</th>
              <th className="text-left py-2 px-2">Foydalanuvchi</th>
            </tr>
          </thead>
          <tbody>
            {data.map(m => (
              <tr key={m.id} className="border-b border-slate-100">
                <td className="py-2 px-2 text-xs text-slate-500 whitespace-nowrap">
                  {new Date(m.occurred_at).toLocaleString('uz-UZ', { hour12: false })}
                </td>
                <td className="py-2 px-2">
                  <span className={
                    'badge ' +
                    (m.movement_type === 'receipt' ? 'bg-green-100 text-green-800' :
                     m.movement_type === 'issue'   ? 'bg-red-100 text-red-700' :
                     'bg-slate-100 text-slate-700')
                  }>{TYPE_LABELS[m.movement_type] || m.movement_type}</span>
                </td>
                <td className="py-2 px-2 text-slate-600 text-xs">{m.warehouse_name}</td>
                <td className="py-2 px-2 text-xs">
                  {m.material_code ? (
                    <span>
                      <span className="font-mono">{m.material_code}</span>{' '}
                      <span className="text-slate-500">{m.material_name}</span>
                    </span>
                  ) : (
                    <span>
                      <span className="font-mono">{m.model_code || '—'}</span>
                      {m.color_name && <span className="text-slate-500"> · {m.color_name}</span>}
                      {m.size_code  && <span className="text-slate-500"> · {m.size_code}</span>}
                    </span>
                  )}
                </td>
                <td className={
                  'py-2 px-2 text-right font-mono ' +
                  (m.qty > 0 ? 'text-green-700' : m.qty < 0 ? 'text-red-700' : '')
                }>{m.qty > 0 ? '+' : ''}{m.qty}</td>
                <td className="py-2 px-2 text-xs text-slate-600">{m.user_name || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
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
