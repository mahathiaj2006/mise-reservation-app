import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export default function StaffConfig() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ email: '', password: '', role: 'staff' });
  const [error, setError] = useState('');

  useEffect(() => { api.get('/auth/users').then(setUsers); }, []);

  async function create(e) {
    e.preventDefault();
    setError('');
    try {
      const created = await api.post('/auth/register', form);
      setUsers(prev => [...prev, created]);
      setForm({ email: '', password: '', role: 'staff' });
    } catch (e) { setError(e.message); }
  }

  async function remove(id) {
    if (!confirm('Remove this user?')) return;
    await api.delete(`/auth/users/${id}`);
    setUsers(prev => prev.filter(u => u._id !== id));
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-gray-800">Staff Accounts</h2>

      <form onSubmit={create} className="bg-white rounded-xl shadow-sm p-4 flex gap-3 items-end flex-wrap max-w-lg">
        <div className="flex-1 min-w-36">
          <label className="text-xs text-gray-500">Email</label>
          <input type="email" required value={form.email}
            onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
            className="w-full mt-1 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
        </div>
        <div className="flex-1 min-w-32">
          <label className="text-xs text-gray-500">Password</label>
          <input type="password" required value={form.password}
            onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
            className="w-full mt-1 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
        </div>
        <div>
          <label className="text-xs text-gray-500">Role</label>
          <select value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
            className="w-full mt-1 border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <button type="submit" className="bg-indigo-600 text-white text-sm px-4 py-1.5 rounded-lg hover:bg-indigo-700 h-9">
          Add
        </button>
        {error && <p className="w-full text-xs text-red-500">{error}</p>}
      </form>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden max-w-lg">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              {['Email', 'Role', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map(u => (
              <tr key={u._id}>
                <td className="px-4 py-3 text-gray-800">{u.email}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize
                    ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                    {u.role}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {u._id !== user?.id && (
                    <button onClick={() => remove(u._id)} className="text-xs text-red-400 hover:underline">Remove</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
