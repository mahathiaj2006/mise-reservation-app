import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function NewReservationModal({ date, onClose, onCreated }) {
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState({ tableId: '', startTime: '', endTime: '', partySize: 2, guestName: '', guestEmail: '', guestPhone: '', notes: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (form.partySize >= 1) {
      api.get(`/availability?date=${date}&partySize=${form.partySize}`).then(setSlots).catch(() => {});
    }
  }, [date, form.partySize]);

  function pickSlot(s) {
    setForm(p => ({ ...p, tableId: s.tableId, startTime: s.startTime, endTime: s.endTime }));
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/reservations', form);
      onCreated(res);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  const selectedSlot = slots.find(s => s.startTime === form.startTime && s.tableId === form.tableId);

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-5 space-y-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-gray-800">New Reservation</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs text-gray-500">Party size</label>
              <input type="number" min={1} max={20} value={form.partySize}
                onChange={e => setForm(p => ({ ...p, partySize: +e.target.value }))}
                className="w-full mt-1 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
          </div>

          {slots.length > 0 && (
            <div>
              <label className="text-xs text-gray-500">Pick a slot</label>
              <div className="grid grid-cols-3 gap-1.5 mt-1 max-h-36 overflow-y-auto">
                {slots.map((s, i) => (
                  <button type="button" key={i} onClick={() => pickSlot(s)}
                    className={`border rounded-lg py-1.5 text-xs font-medium transition
                      ${selectedSlot === s ? 'bg-indigo-600 text-white border-indigo-600' : 'hover:border-indigo-400 text-gray-700'}`}>
                    {s.time}
                    <span className="block font-normal opacity-70">{s.tableName}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {[['guestName','Name','text',true],['guestEmail','Email','email',true],['guestPhone','Phone','tel',false]].map(([k,l,t,req]) => (
            <div key={k}>
              <label className="text-xs text-gray-500">{l}{req ? ' *' : ''}</label>
              <input type={t} required={req} value={form[k]}
                onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))}
                className="w-full mt-1 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
          ))}
          <div>
            <label className="text-xs text-gray-500">Notes</label>
            <textarea rows={2} value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
              className="w-full mt-1 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}
          <button type="submit" disabled={loading || !form.startTime}
            className="w-full bg-indigo-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50">
            {loading ? 'Booking…' : 'Create Reservation'}
          </button>
        </form>
      </div>
    </div>
  );
}
