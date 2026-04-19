import { useEffect, useState } from 'react';
import { api } from '../../lib/api';

const empty = { name: '', capacity: 2, location: 'indoor', minDuration: 60, maxDuration: 120 };

export default function TablesConfig() {
  const [tables, setTables] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api.get('/tables').then(setTables); }, []);

  async function save(e) {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        const updated = await api.patch(`/tables/${editing}`, form);
        setTables(prev => prev.map(t => t._id === editing ? updated : t));
      } else {
        const created = await api.post('/tables', form);
        setTables(prev => [...prev, created]);
      }
      setForm(empty);
      setEditing(null);
    } catch (e) { setError(e.message); }
  }

  async function toggle(table) {
    const updated = await api.patch(`/tables/${table._id}`, { isActive: !table.isActive });
    setTables(prev => prev.map(t => t._id === table._id ? updated : t));
  }

  function startEdit(table) {
    setEditing(table._id);
    setForm({ name: table.name, capacity: table.capacity, location: table.location,
      minDuration: table.minDuration, maxDuration: table.maxDuration });
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-gray-800">Tables</h2>

      <form onSubmit={save} className="bg-white rounded-xl shadow-sm p-4 grid grid-cols-2 gap-3 max-w-lg">
        <h3 className="col-span-2 font-medium text-gray-700">{editing ? 'Edit Table' : 'Add Table'}</h3>
        {[['name','Name','text'],['capacity','Capacity','number'],['minDuration','Min Duration (min)','number'],['maxDuration','Max Duration (min)','number']].map(([k,l,t]) => (
          <div key={k}>
            <label className="text-xs text-gray-500">{l}</label>
            <input type={t} required value={form[k]} onChange={e => setForm(p => ({ ...p, [k]: t === 'number' ? +e.target.value : e.target.value }))}
              className="w-full mt-1 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
        ))}
        <div>
          <label className="text-xs text-gray-500">Location</label>
          <select value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))}
            className="w-full mt-1 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
            {['indoor','outdoor','bar'].map(l => <option key={l}>{l}</option>)}
          </select>
        </div>
        {error && <p className="col-span-2 text-xs text-red-500">{error}</p>}
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="bg-indigo-600 text-white text-sm px-4 py-1.5 rounded-lg hover:bg-indigo-700">
            {editing ? 'Update' : 'Add'}
          </button>
          {editing && <button type="button" onClick={() => { setEditing(null); setForm(empty); }}
            className="text-sm px-4 py-1.5 border rounded-lg hover:bg-gray-50">Cancel</button>}
        </div>
      </form>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>{['Name','Capacity','Location','Duration','Active',''].map(h => (
              <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {tables.map(t => (
              <tr key={t._id} className={t.isActive ? '' : 'opacity-50'}>
                <td className="px-4 py-3 font-medium text-gray-800">{t.name}</td>
                <td className="px-4 py-3 text-gray-600">{t.capacity}</td>
                <td className="px-4 py-3 text-gray-600 capitalize">{t.location}</td>
                <td className="px-4 py-3 text-gray-600">{t.minDuration}–{t.maxDuration} min</td>
                <td className="px-4 py-3">
                  <button onClick={() => toggle(t)}
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${t.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {t.isActive ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => startEdit(t)} className="text-xs text-indigo-600 hover:underline">Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
