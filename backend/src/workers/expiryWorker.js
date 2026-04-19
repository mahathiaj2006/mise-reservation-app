const cron = require('node-cron');
const Reservation = require('../models/Reservation');
const { getIO } = require('../socket');

function startExpiryWorker() {
  // Runs every 60 seconds
  cron.schedule('* * * * *', async () => {
    try {
      const expired = await Reservation.find({
        status: 'pending',
        expiresAt: { $lt: new Date() },
      });
      if (!expired.length) return;

      const ids = expired.map(r => r._id);
      await Reservation.updateMany({ _id: { $in: ids } }, { status: 'expired', expiresAt: null });

      const io = getIO();
      for (const r of expired) {
        const dateKey = r.startTime.toISOString().slice(0, 10);
        io.to(`date:${dateKey}`).emit('reservation:expired', { _id: r._id, status: 'expired' });
        io.to(`reservation:${r._id}`).emit('reservation:expired', { _id: r._id, status: 'expired' });
      }
    } catch (err) {
      console.error('Expiry worker error:', err);
    }
  });
  console.log('Expiry worker started');
}

module.exports = { startExpiryWorker };
