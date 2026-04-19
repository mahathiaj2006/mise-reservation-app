import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../lib/api';

// Guest accesses this page via /manage?id=<reservationId>
// No token auth needed for read; cancel uses the public DELETE endpoint
// (In production you'd verify a signed token — see backend GUEST_TOKEN_SECRET)
export default function GuestManagePage() {
  const [params] = useSearchParams();
  const id = params.get('id');
  const [reservation, setReservation] = useState(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return setError('No reservation ID provided.');
    api.get(`/reservations/${id}`).then(setReservation).catch(e => setError(e.message));
  }, [id]);

  async function cancel() {
    if (!confirm('Cancel this reservation?')) return;
    setLoading(true);
    try {
      await api.delete(`/reservations/${id}`);
      setDone('Your reservation has been cancelled.');
      setReservation(prev => ({ ...prev, status: 'cancelled' }));
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  if (error) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-red-500">{error}</p>
    </div>
  );
  if (!reservation) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-gray-400">Loading…</p>
    </div>
  );

  const start = new Date(reservation.startTime);
  const canCancel = !['cancelled', 'expired', 'done'].includes(reservation.status);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-md p-6 space-y-4">
        <h1 className="text-xl font-bold text-gray-800">Your Reservation</h1>

        <div className="space-y-1 text-sm text-gray-700">
          <p><span className="font-medium">Name:</span> {reservation.guestName}</p>
          <p><span className="font-medium">Date:</span> {start.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          <p><span className="font-medium">Time:</span> {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
          <p><span className="font-medium">Guests:</span> {reservation.partySize}</p>
          <p><span className="font-medium">Status:</span> <span className="capitalize">{reservation.status}</span></p>
        </div>

        {done && <p className="text-sm text-green-600 bg-green-50 rounded-lg p-3">{done}</p>}

        {canCancel && !done && (
          <button onClick={cancel} disabled={loading}
            className="w-full bg-red-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-red-700 disabled:opacity-50">
            {loading ? 'Cancelling…' : 'Cancel Reservation'}
          </button>
        )}

        <Link to="/" className="block text-center text-sm text-indigo-600 hover:underline">
          Make a new booking
        </Link>
      </div>
    </div>
  );
}
