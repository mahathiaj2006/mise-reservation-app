import { useEffect, useState, useCallback } from 'react';
import { api } from '../../lib/api';
import socket from '../../lib/socket';
import ReservationDrawer from '../../components/ReservationDrawer';
import NewReservationModal from '../../components/NewReservationModal';

const STATUS_CELL = {
  pending:   'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  seated:    'bg-blue-50 text-blue-700 border-blue-200',
  done:      'bg-stone-100 text-stone-400 border-stone-200',
  cancelled: 'bg-red-50 text-red-400 border-red-100',
  expired:   'bg-stone-50 text-stone-300 border-stone-100',
};

const today = new Date().toISOString().slice(0, 10);

export default function TodayView() {
  const [date, setDate] = useState(today);
  const [tables, setTables] = useState([]);
  const [slots, setSlots] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showNew, setShowNew] = useState(false);

  const load = useCallback(async () => {
    const [t, s, r] = await Promise.all([
      api.get('/tables'),
      api.get(`/slots?dayOfWeek=${new Date(date).getDay()}`),
      api.get(`/reservations?date=${date}&limit=200`),
    ]);
    setTables(t.filter(x => x.isActive));
    setSlots(s.filter(x => x.isActive));
    setReservations(r.reservations);
  }, [date]);

  useEffect(() => {
    load();
    socket.connect();
    socket.emit('join:date', date);

    function patch(data) {
      setReservations(prev => {
        const idx = prev.findIndex(r => r._id === data._id);
        if (idx === -1) return data.tableId ? [data, ...prev] : prev;
        const next = [...prev];
        next[idx] = { ...next[idx], ...data };
        return next;
      });
    }
    socket.on('reservation:created', patch);
    socket.on('reservation:updated', patch);
    socket.on('reservation:expired', patch);

    return () => {
      socket.emit('leave:date', date);
      socket.off('reservation:created', patch);
      socket.off('reservation:updated', patch);
      socket.off('reservation:expired', patch);
      socket.disconnect();
    };
  }, [date, load]);

  function getCell(tableId, slotTime) {
    return reservations.find(r => {
      const t = new Date(r.startTime).toTimeString().slice(0, 5);
      return r.tableId?._id === tableId || r.tableId === tableId
        ? t === slotTime : false;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <h2 className="text-lg font-bold text-stone-800">Table Grid</h2>
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          className="border border-stone-200 rounded-xl px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400" />
        <button onClick={() => setShowNew(true)}
          className="ml-auto bg-amber-500 hover:bg-amber-600 text-white text-sm px-4 py-1.5 rounded-xl font-medium transition">
          + New Reservation
        </button>
      </div>

      {/* Legend */}
      <div className="flex gap-2 flex-wrap text-xs">
        {Object.entries(STATUS_CELL).map(([s, cls]) => (
          <span key={s} className={`px-2 py-0.5 rounded-lg border capitalize font-medium ${cls}`}>{s}</span>
        ))}
      </div>

      {/* Grid */}
      <div className="overflow-x-auto rounded-2xl border border-stone-100 bg-white shadow-sm">
        <table className="min-w-full text-sm border-collapse">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-100">
              <th className="text-left px-4 py-3 text-stone-400 font-medium text-xs uppercase tracking-wide w-20">Time</th>
              {tables.map(t => (
                <th key={t._id} className="px-3 py-3 text-stone-600 font-semibold text-center text-xs">
                  {t.name}
                  <span className="block font-normal text-stone-400">{t.capacity}p · {t.location}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slots.map(slot => (
              <tr key={slot._id} className="border-t border-stone-50">
                <td className="px-4 py-2 text-stone-400 font-mono text-xs">{slot.time}</td>
                {tables.map(table => {
                  const res = getCell(table._id, slot.time);
                  return (
                    <td key={table._id} className="px-2 py-1.5 text-center">
                      {res ? (
                        <button onClick={() => setSelected(res)}
                          className={`w-full rounded-xl border px-2 py-2 text-xs font-medium truncate transition hover:opacity-80 ${STATUS_CELL[res.status] || ''}`}>
                          {res.guestName}
                          <span className="block font-normal opacity-70">{res.partySize}p</span>
                        </button>
                      ) : (
                        <span className="block w-full h-10 rounded-xl border border-dashed border-stone-100" />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {slots.length === 0 && <p className="text-center text-stone-400 py-10 text-sm">No slots configured for this day.</p>}
      </div>

      {selected && (
        <ReservationDrawer reservation={selected} onClose={() => setSelected(null)}
          onUpdate={updated => {
            setReservations(prev => prev.map(r => r._id === updated._id ? updated : r));
            setSelected(null);
          }} />
      )}
      {showNew && (
        <NewReservationModal date={date} onClose={() => setShowNew(false)}
          onCreated={r => { setReservations(prev => [r, ...prev]); setShowNew(false); }} />
      )}
    </div>
  );
}
