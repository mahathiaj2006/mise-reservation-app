import { useEffect, useState } from 'react';
import { api } from '../../lib/api';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const empty = { dayOfWeek: 1, time: '12:00' };

export default function SlotsConfig() {
  const [slots, setSlots] = useState([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  useEffect(() => { api.get('/slots').then(setSlots); }, []);

  async function add(e) {
    e.preventDefault();
    setError('');
    try {
      const created = await api.post('/slots', form);
      setSlots(prev => [...prev, created]);
      setForm(empty);
    } catch (e) { setError(e.message); }
  }

  async function toggle(slot) {
    const updated = await api.patch(`/slots/${slot._id}`, { isActive: !slot.isActive });
    setSlots(prev => prev.map(s => s._id === slot._id ? updated : s));
  }

  async function remove(id) {
    await api.delete(`/slots/${id}`);
    setSlots(prev => prev.filter(s => s._id !== id));
  }

  const grouped = DAYS.reduce((acc, _, i) => {
    acc[i] = slots.filter(s => s.dayOfWeek === i);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-gray-800">Time Slots</h2>

      <form onSubmit={add} className="bg-white rounded-xl shadow-sm p-4 flex gap-3 items-end max-w-sm">
        <div>
          <label className="text-xs text-gray-500">Day</label>
          <select value={form.dayOfWeek} onChange={e => setForm(p => ({ ...p, dayOfWeek: +e.target.value }))}
            className="w-full mt-1 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
            {DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500">Time</label>
          <input type="time" required value={form.time} onChange={e => setForm(p => ({ ...p, time: e.target.value }))}
            className="w-full mt-1 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
        </div>
        <button type="submit" className="bg-indigo-600 text-white text-sm px-4 py-1.5 rounded-lg hover:bg-indigo-700 h-9">Add</button>
        {error && <p className="text-xs text-red-500">{error}</p>}
      </form>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {DAYS.map((day, i) => (
          <div key={i} className="bg-white rounded-xl shadow-sm p-3">
            <h3 className="font-semibold text-gray-700 mb-2">{day}</h3>
            {grouped[i].length === 0
              ? <p className="text-xs text-gray-400">No slots</p>
              : grouped[i].map(s => (
                <div key={s._id} className="flex items-center justify-between py-0.5">
                  <span className={`text-sm font-mono ${s.isActive ? 'text-gray-800' : 'text-gray-400 line-through'}`}>{s.time}</span>
                  <div className="flex gap-1">
                    <button onClick={() => toggle(s)} className="text-xs text-indigo-500 hover:underline">
                      {s.isActive ? 'Off' : 'On'}
                    </button>
                    <button onClick={() => remove(s._id)} className="text-xs text-red-400 hover:underline">Del</button>
                  </div>
                </div>
              ))
            }
          </div>
        ))}
      </div>
    </div>
  );
}
