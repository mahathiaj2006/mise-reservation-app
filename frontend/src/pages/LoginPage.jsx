import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const INPUT = 'w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 transition';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center p-4">
      <div className="mb-8 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="text-3xl">🍽</span>
          <span className="font-bold text-2xl tracking-tight text-stone-800">Mise</span>
        </div>
        <p className="text-stone-400 text-sm">Staff & admin portal</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-stone-100 w-full max-w-sm p-6 space-y-5">
        <h1 className="font-semibold text-stone-700">Sign in</h1>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Email</label>
            <input type="email" required autoFocus value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              placeholder="you@restaurant.com"
              className={`${INPUT} mt-1`} />
          </div>
          <div>
            <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Password</label>
            <input type="password" required value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              className={`${INPUT} mt-1`} />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button type="submit" disabled={loading}
            className="w-full bg-stone-800 hover:bg-stone-900 text-white rounded-xl py-2.5 text-sm font-semibold transition disabled:opacity-50">
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>

      <Link to="/" className="mt-6 text-sm text-stone-400 hover:text-amber-600 transition">
        ← Back to booking
      </Link>
    </div>
  );
}
