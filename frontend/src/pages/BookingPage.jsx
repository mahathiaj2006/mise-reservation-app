import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const today = new Date().toISOString().slice(0, 10);

const INPUT = 'w-full border border-stone-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-400 transition';

export default function BookingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [date, setDate] = useState(today);
  const [partySize, setPartySize] = useState(2);
  const [slots, setSlots] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ guestName: '', guestEmail: '', guestPhone: '', notes: '' });

  async function fetchSlots() {
    setError('');
    setLoading(true);
    setSelected(null);
    try {
      const data = await api.get(`/availability?date=${date}&partySize=${partySize}`);
      setSlots(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const reservation = await api.post('/reservations', {
        tableId: selected.tableId,
        startTime: selected.startTime,
        endTime: selected.endTime,
        partySize,
        ...form,
      });
      navigate(`/confirmation/${reservation._id}`);
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  const dateLabel = date
    ? new Date(date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
    : '';

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      {/* Nav */}
      <header className="bg-white border-b border-stone-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🍽</span>
          <span className="font-bold text-xl tracking-tight text-stone-800">Mise</span>
        </div>
        {user ? (
          ['admin', 'staff'].includes(user.role)
            ? <Link to="/dashboard" className="text-sm text-amber-600 font-medium hover:underline">Dashboard →</Link>
            : <Link to="/manage" className="text-sm text-amber-600 hover:underline">My Booking</Link>
        ) : (
          <Link to="/login" className="text-sm text-stone-400 hover:text-amber-600 transition">Staff login</Link>
        )}
      </header>

      {/* Hero */}
      <div className="bg-stone-800 text-white px-6 py-10 text-center">
        <h1 className="text-3xl font-bold tracking-tight mb-1">Reserve your table</h1>
        <p className="text-stone-400 text-sm">Simple, instant, no account needed</p>
      </div>

      {/* Main — two-panel on md+ */}
      <div className="flex-1 flex flex-col md:flex-row gap-0 max-w-5xl mx-auto w-full p-4 md:p-8 md:gap-6">

        {/* Left panel — search + slots */}
        <div className="md:w-96 shrink-0 space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-stone-100 p-5 space-y-4">
            <h2 className="font-semibold text-stone-700">Find a table</h2>
            <div>
              <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Date</label>
              <input type="date" min={today} value={date}
                onChange={e => { setDate(e.target.value); setSlots([]); setSelected(null); }}
                className={`${INPUT} mt-1`} />
            </div>
            <div>
              <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Guests</label>
              <div className="flex items-center gap-3 mt-1">
                <button type="button"
                  onClick={() => { setPartySize(p => Math.max(1, p - 1)); setSlots([]); setSelected(null); }}
                  className="w-9 h-9 rounded-xl border border-stone-200 text-stone-600 text-lg font-bold hover:bg-stone-50 flex items-center justify-center">−</button>
                <span className="text-lg font-semibold text-stone-800 w-6 text-center">{partySize}</span>
                <button type="button"
                  onClick={() => { setPartySize(p => Math.min(20, p + 1)); setSlots([]); setSelected(null); }}
                  className="w-9 h-9 rounded-xl border border-stone-200 text-stone-600 text-lg font-bold hover:bg-stone-50 flex items-center justify-center">+</button>
              </div>
            </div>
            <button onClick={fetchSlots} disabled={loading}
              className="w-full bg-amber-500 hover:bg-amber-600 text-white rounded-xl py-2.5 text-sm font-semibold transition disabled:opacity-50">
              {loading ? 'Checking…' : 'Check Availability'}
            </button>
            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>

          {/* Slot list */}
          {slots.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-stone-100 p-5 space-y-2">
              <p className="text-xs font-medium text-stone-500 uppercase tracking-wide mb-3">
                {dateLabel} · {slots.length} available
              </p>
              <div className="grid grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                {slots.map((s, i) => (
                  <button key={i} onClick={() => setSelected(s)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition
                      ${selected === s
                        ? 'bg-amber-500 border-amber-500 text-white'
                        : 'border-stone-200 hover:border-amber-400 text-stone-700'}`}>
                    <span className="block font-semibold text-sm">{s.time}</span>
                    <span className="block text-xs opacity-70">{s.tableName} · {s.capacity} seats</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {slots.length === 0 && !loading && (
            <p className="text-center text-stone-400 text-sm py-4">Select a date and check availability.</p>
          )}
        </div>

        {/* Right panel — booking form */}
        <div className="flex-1 mt-4 md:mt-0">
          {selected ? (
            <div className="bg-white rounded-2xl shadow-sm border border-stone-100 p-5 h-full">
              {/* Selected slot summary */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-5 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-stone-800">{dateLabel}</p>
                  <p className="text-sm text-stone-500">{selected.time} · {selected.tableName} · {partySize} guest{partySize > 1 ? 's' : ''}</p>
                </div>
                <button onClick={() => setSelected(null)} className="text-stone-400 hover:text-stone-600 text-xl leading-none">&times;</button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="font-semibold text-stone-700">Your details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Full Name *</label>
                    <input type="text" required value={form.guestName}
                      onChange={e => setForm(p => ({ ...p, guestName: e.target.value }))}
                      placeholder="Jane Smith"
                      className={`${INPUT} mt-1`} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Email *</label>
                    <input type="email" required value={form.guestEmail}
                      onChange={e => setForm(p => ({ ...p, guestEmail: e.target.value }))}
                      placeholder="jane@example.com"
                      className={`${INPUT} mt-1`} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Phone</label>
                    <input type="tel" value={form.guestPhone}
                      onChange={e => setForm(p => ({ ...p, guestPhone: e.target.value }))}
                      placeholder="+1 555 000 0000"
                      className={`${INPUT} mt-1`} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Special requests</label>
                    <textarea rows={2} value={form.notes}
                      onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                      placeholder="Dietary needs, occasion, seating preference…"
                      className={`${INPUT} mt-1 resize-none`} />
                  </div>
                </div>
                {error && <p className="text-sm text-red-500">{error}</p>}
                <button type="submit" disabled={submitting}
                  className="w-full bg-stone-800 hover:bg-stone-900 text-white rounded-xl py-3 text-sm font-semibold transition disabled:opacity-50">
                  {submitting ? 'Confirming…' : 'Confirm Reservation'}
                </button>
                <p className="text-xs text-stone-400 text-center">
                  You'll receive a confirmation reference immediately.
                </p>
              </form>
            </div>
          ) : (
            <div className="hidden md:flex flex-col items-center justify-center h-full text-center text-stone-300 gap-3 rounded-2xl border-2 border-dashed border-stone-200">
              <span className="text-5xl">🪑</span>
              <p className="text-sm font-medium">Select a time slot to continue</p>
            </div>
          )}
        </div>
      </div>

      <footer className="text-center text-xs text-stone-400 py-6">
        © {new Date().getFullYear()} Mise · All rights reserved
      </footer>
    </div>
  );
}
