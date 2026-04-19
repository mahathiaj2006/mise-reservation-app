const router = require('express').Router();
const Table = require('../models/Table');
const TimeSlot = require('../models/TimeSlot');
const Reservation = require('../models/Reservation');

// GET /api/availability?date=YYYY-MM-DD&partySize=N
router.get('/', async (req, res, next) => {
  try {
    const { date, partySize } = req.query;
    if (!date || !partySize) return res.status(400).json({ error: 'date and partySize required' });

    const dayOfWeek = new Date(date).getDay();
    const [tables, slots] = await Promise.all([
      Table.find({ capacity: { $gte: parseInt(partySize) }, isActive: true }),
      TimeSlot.find({ dayOfWeek, isActive: true }).sort({ time: 1 }),
    ]);

    // Fetch all blocking reservations for the day
    const dayStart = new Date(date);
    const dayEnd = new Date(date);
    dayEnd.setDate(dayEnd.getDate() + 1);
    const existing = await Reservation.find({
      tableId: { $in: tables.map(t => t._id) },
      status: { $in: ['pending', 'confirmed'] },
      startTime: { $lt: dayEnd },
      endTime: { $gt: dayStart },
    });

    const available = [];
    for (const table of tables) {
      for (const slot of slots) {
        const [h, m] = slot.time.split(':').map(Number);
        const slotStart = new Date(date);
        slotStart.setHours(h, m, 0, 0);
        const slotEnd = new Date(slotStart.getTime() + table.minDuration * 60000);

        const conflict = existing.some(
          r =>
            r.tableId.toString() === table._id.toString() &&
            r.startTime < slotEnd &&
            r.endTime > slotStart
        );
        if (!conflict) {
          available.push({ tableId: table._id, tableName: table.name, capacity: table.capacity,
            location: table.location, slotId: slot._id, time: slot.time,
            startTime: slotStart, endTime: slotEnd });
        }
      }
    }
    res.json(available);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
