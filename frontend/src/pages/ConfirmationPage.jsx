import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';
import socket from '../lib/socket';

const STATUS_COLORS = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  expired: 'bg-gray-100 text-gray-600',
  seated: 'bg-blue-100 text-blue-800',
  done: 'bg-gray-100 text-gray-600',
};

export default function ConfirmationPage() {
  const { id } = useParams();
  const [reservation, setReservation] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/reservations/${id}`)
      .then(setReservation)
      .catch(e => setError(e.message));

    socket.connect();
    socket.emit('join:reservation', id);

    function onUpdate(data) {
      if (data._id === id || data._id?.toString() === id) {
        setReservation(prev => prev ? { ...prev, ...data } : data);
      }
    }
    socket.on('reservation:updated', onUpdate);
    socket.on('reservation:expired', onUpdate);

    return () => {
      socket.off('reservation:updated', onUpdate);
      socket.off('reservation:expired', onUpdate);
      socket.disconnect();
    };
  }, [id]);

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

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      <header className="bg-white border-b border-stone-100 px-6 py-4 flex items-center gap-2">
        <span className="text-2xl">🍽</span>
        <span className="font-bold text-xl tracking-tight text-stone-800">Mise</span>
      </header>
      <div className="flex-1 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-stone-100 w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-stone-800">Booking Received</h1>
          <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${STATUS_COLORS[reservation.status] || ''}`}>
            {reservation.status}
          </span>
        </div>

        <div className="space-y-1 text-sm text-stone-700">
          <p><span className="font-medium">Reference:</span> <span className="font-mono text-xs text-stone-500">{reservation._id}</span></p>
          <p><span className="font-medium">Name:</span> {reservation.guestName}</p>
          <p><span className="font-medium">Date:</span> {start.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          <p><span className="font-medium">Time:</span> {start.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</p>
          <p><span className="font-medium">Guests:</span> {reservation.partySize}</p>
          <p><span className="font-medium">Table:</span> {reservation.tableId?.name || '—'}</p>
          {reservation.notes && <p><span className="font-medium">Notes:</span> {reservation.notes}</p>}
        </div>

        {reservation.status === 'pending' && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
            Your booking is pending confirmation. We'll confirm it shortly.
          </p>
        )}
        {reservation.status === 'confirmed' && (
          <p className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-xl p-3">
            Your reservation is confirmed. See you soon!
          </p>
        )}

        <div className="flex gap-3 pt-1">
          <Link to="/" className="flex-1 text-center text-sm border border-stone-200 rounded-xl py-2 text-stone-600 hover:bg-stone-50 transition">
            New booking
          </Link>
          <Link to={`/manage?id=${reservation._id}`} className="flex-1 text-center text-sm bg-stone-800 text-white rounded-xl py-2 hover:bg-stone-900 transition">
            Manage booking
          </Link>
        </div>
      </div>
      </div>
    </div>
  );
}
