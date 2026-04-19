const mongoose = require('mongoose');
const Reservation = require('../models/Reservation');
const { acquireLock, releaseLock } = require('./lock');

const PENDING_TTL_MS = (parseInt(process.env.PENDING_TTL_MINUTES) || 10) * 60 * 1000;

/**
 * Atomically create a reservation.
 * @param {object} data - { tableId, startTime, endTime, guestName, guestEmail, guestPhone, partySize, notes }
 * @param {object} options - { forceConfirmed: bool } for staff-created bookings
 * @returns {Promise<Reservation>}
 */
async function bookSlot(data, { forceConfirmed = false } = {}) {
  const { tableId, startTime, endTime } = data;

  const lockKey = acquireLock(tableId, startTime);
  if (!lockKey) {
    const err = new Error('Slot temporarily locked, please retry.');
    err.status = 409;
    throw err;
  }

  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const conflict = await Reservation.findOne({
      tableId,
      status: { $in: ['pending', 'confirmed'] },
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    }).session(session);

    if (conflict) {
      await session.abortTransaction();
      const err = new Error('This slot is no longer available.');
      err.status = 409;
      throw err;
    }

    const [reservation] = await Reservation.create(
      [
        {
          ...data,
          status: forceConfirmed ? 'confirmed' : 'pending',
          expiresAt: forceConfirmed ? null : new Date(Date.now() + PENDING_TTL_MS),
        },
      ],
      { session }
    );

    await session.commitTransaction();
    return reservation;
  } catch (err) {
    if (session.inTransaction()) await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
    releaseLock(lockKey);
  }
}

module.exports = { bookSlot };
