import { useEffect, useState } from 'react';
import { api } from '../../lib/api';

const STATUSES = ['', 'pending', 'confirmed', 'seated', 'done', 'cancelled', 'expired'];
const today = new Date().toISOString().slice(0, 10);

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-green-100 text-green-700',
  seated: 'bg-blue-100 text-blue-700',
  done: 'bg-gray-100 text-gray-500',
  cancelled: 'bg-red-100 text-red-500',
  expired: 'bg-gray-100 text-gray-400',
};

export default function AllReservations() {
  const [filters, setFilters] = useState({ date: today, status: '', partySize: '' });
  const [reservations, setReservations] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  async function load(p = 1) {
    setLoading(true);
    try {
      const q = new URLSearchParams({ page: p, limit: 20 });
      if (filters.date) q.set('date', filters.date);
      if (filters.status) q.set('status', filters.status);
      if (filters.partySize) q.set('partySize', filters.partySize);
      const data = await api.get(`/reservations?${q}`);
      setReservations(data.reservations);
      setTotal(data.total);
      setPage(p);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(1); }, [filters]);

  async function changeStatus(id, status) {
    const updated = await api.patch(`/reservations/${id}`, { status });
    setReservations(prev => prev.map(r => r._id === id ? updated : r));
  }

  async function exportCSV() {
    const q = filters.date ? `?date=${filters.date}` : '';
    window.open(`/api/reservations/export${q}`, '_blank');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="text-lg font-bold text-gray-800">All Reservations</h2>
        <input type="date" value={filters.date}
          onChange={e => setFilters(p => ({ ...p, date: e.target.value }))}
          className="border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
        <select value={filters.status}
          onChange={e => setFilters(p => ({ ...p, status: e.target.value }))}
          className="border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
          {STATUSES.map(s => <option key={s} value={s}>{s || 'All statuses'}</option>)}
        </select>
        <input type="number" min={1} placeholder="Min guests" value={filters.partySize}
          onChange={e => setFilters(p => ({ ...p, partySize: e.target.value }))}
          className="border rounded-lg px-3 py-1.5 text-sm w-28 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
        <button onClick={exportCSV}
          className="ml-auto text-sm border border-gray-300 px-3 py-1.5 rounded-lg hover:bg-gray-50">
          Export CSV
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr>
              {['Guest', 'Date & Time', 'Party', 'Table', 'Status', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-400">Loading…</td></tr>
            ) : reservations.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-8 text-gray-400">No reservations found.</td></tr>
            ) : reservations.map(r => (
              <tr key={r._id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-800">{r.guestName}</p>
                  <p className="text-xs text-gray-400">{r.guestEmail}</p>
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {new Date(r.startTime).toLocaleDateString()}{' '}
                  {new Date(r.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </td>
                <td className="px-4 py-3 text-gray-600">{r.partySize}</td>
                <td className="px-4 py-3 text-gray-600">{r.tableId?.name || '—'}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize font-medium ${STATUS_BADGE[r.status] || ''}`}>
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1 flex-wrap">
                    {r.status === 'pending' && (
                      <button onClick={() => changeStatus(r._id, 'confirmed')}
                        className="text-xs bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700">Confirm</button>
                    )}
                    {r.status === 'confirmed' && (
                      <button onClick={() => changeStatus(r._id, 'seated')}
                        className="text-xs bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700">Seat</button>
                    )}
                    {r.status === 'seated' && (
                      <button onClick={() => changeStatus(r._id, 'done')}
                        className="text-xs bg-gray-600 text-white px-2 py-1 rounded hover:bg-gray-700">Done</button>
                    )}
                    {!['cancelled', 'expired', 'done'].includes(r.status) && (
                      <button onClick={() => changeStatus(r._id, 'cancelled')}
                        className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded hover:bg-red-200">Cancel</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {total > 20 && (
        <div className="flex gap-2 justify-end text-sm">
          <button disabled={page === 1} onClick={() => load(page - 1)}
            className="px-3 py-1 border rounded disabled:opacity-40">Prev</button>
          <span className="px-3 py-1 text-gray-500">{page} / {Math.ceil(total / 20)}</span>
          <button disabled={page >= Math.ceil(total / 20)} onClick={() => load(page + 1)}
            className="px-3 py-1 border rounded disabled:opacity-40">Next</button>
        </div>
      )}
    </div>
  );
}
