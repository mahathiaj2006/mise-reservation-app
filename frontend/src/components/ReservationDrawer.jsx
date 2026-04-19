import { useState, useEffect } from 'react';
import { api } from '../lib/api';

const ACTIONS = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['seated', 'cancelled'],
  seated:    ['done'],
};

const ACTION_LABELS = {
  confirmed: 'Confirm',
  seated: 'Mark Seated',
  done: 'Mark Done',
  cancelled: 'Cancel',
};

export default function ReservationDrawer({ reservation: initial, onClose, onUpdate }) {
  const [res, setRes] = useState(initial);
  const [loading, setLoading] = useState(false);

  // Fetch full reservation to ensure all guest fields + populated tableId are present
  useEffect(() => {
    api.get(`/reservations/${initial._id}`)
      .then(setRes)
      .catch(() => {}); // fall back to initial if fetch fails
  }, [initial._id]);

  async function changeStatus(status) {
    setLoading(true);
    try {
      const updated = await api.patch(`/reservations/${res._id}`, { status });
      setRes(updated);
      onUpdate(updated);
    } finally { setLoading(false); }
  }

  const start = new Date(res.startTime);
  const end = new Date(res.endTime);
  const actions = ACTIONS[res.status] || [];

  return (
    <div className="fixed inset-0 bg-black/30 flex justify-end z-50" onClick={onClose}>
      <div className="bg-white w-80 h-full shadow-xl p-5 space-y-4 overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-gray-800">Reservation</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>

        {/* Guest details */}
        <section className="space-y-1 text-sm text-gray-700">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Guest</h4>
          <p><span className="font-medium">Name:</span> {res.guestName}</p>
          <p><span className="font-medium">Email:</span>{' '}
            <a href={`mailto:${res.guestEmail}`} className="text-indigo-600 hover:underline">{res.guestEmail}</a>
          </p>
          {res.guestPhone && (
            <p><span className="font-medium">Phone:</span>{' '}
              <a href={`tel:${res.guestPhone}`} className="text-indigo-600 hover:underline">{res.guestPhone}</a>
            </p>
          )}
          {res.notes && <p><span className="font-medium">Notes:</span> {res.notes}</p>}
        </section>

        {/* Booking details */}
        <section className="space-y-1 text-sm text-gray-700 border-t pt-3">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Booking</h4>
          <p><span className="font-medium">Party:</span> {res.partySize} guests</p>
          <p><span className="font-medium">Table:</span> {res.tableId?.name || '—'} ({res.tableId?.location || '—'})</p>
          <p><span className="font-medium">Time:</span>{' '}
            {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
            {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
          <p><span className="font-medium">Status:</span>{' '}
            <span className="capitalize font-semibold">{res.status}</span>
          </p>
          <p className="text-xs text-gray-400">Ref: {res._id}</p>
        </section>

        {/* Actions */}
        {actions.length > 0 && (
          <div className="flex flex-col gap-2 pt-2 border-t">
            {actions.map(s => (
              <button key={s} disabled={loading} onClick={() => changeStatus(s)}
                className={`w-full py-2 rounded-lg text-sm font-medium
                  ${s === 'cancelled' ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-indigo-600 text-white hover:bg-indigo-700'}
                  disabled:opacity-50`}>
                {ACTION_LABELS[s]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
