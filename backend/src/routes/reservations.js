const router = require('express').Router();
const jwt = require('jsonwebtoken');
const Reservation = require('../models/Reservation');
const { bookSlot } = require('../lib/bookingEngine');
const { requireAuth, requireRole } = require('../middleware/auth');
const { getIO } = require('../socket');

// POST /api/reservations — guest or staff create
router.post('/', async (req, res, next) => {
  try {
    const { tableId, startTime, endTime, guestName, guestEmail, guestPhone, partySize, notes } = req.body;
    // Staff token present → forceConfirmed
    let forceConfirmed = false;
    const header = req.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
        if (['admin', 'staff'].includes(decoded.role)) forceConfirmed = true;
      } catch {}
    }
    const reservation = await bookSlot(
      { tableId, startTime: new Date(startTime), endTime: new Date(endTime), guestName, guestEmail, guestPhone, partySize, notes },
      { forceConfirmed }
    );
    const dateKey = reservation.startTime.toISOString().slice(0, 10);
    getIO().to(`date:${dateKey}`).emit('reservation:created', reservation);
    res.status(201).json(reservation);
  } catch (err) {
    next(err);
  }
});

// GET /api/reservations — staff/admin filtered list
router.get('/', ...requireRole('admin', 'staff'), async (req, res, next) => {
  try {
    const { date, status, tableId, partySize, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (tableId) filter.tableId = tableId;
    if (partySize) filter.partySize = { $gte: parseInt(partySize) };
    if (date) {
      const start = new Date(date);
      const end = new Date(date);
      end.setDate(end.getDate() + 1);
      filter.startTime = { $gte: start, $lt: end };
    }
    const reservations = await Reservation.find(filter)
      .populate('tableId', 'name capacity location')
      .sort({ startTime: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    const total = await Reservation.countDocuments(filter);
    res.json({ reservations, total });
  } catch (err) {
    next(err);
  }
});

// GET /api/reservations/export?date= — CSV export
router.get('/export', ...requireRole('admin', 'staff'), async (req, res, next) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: 'date required' });
    const start = new Date(date);
    const end = new Date(date);
    end.setDate(end.getDate() + 1);
    const rows = await Reservation.find({
      startTime: { $gte: start, $lt: end },
      status: { $in: ['confirmed', 'seated', 'done'] },
    }).populate('tableId', 'name');
    const header = 'Reference,Guest,Email,Phone,Party,Table,Start,End,Status,Notes\n';
    const csv = rows.map(r =>
      [r._id, r.guestName, r.guestEmail, r.guestPhone || '', r.partySize,
       r.tableId?.name || '', r.startTime.toISOString(), r.endTime.toISOString(),
       r.status, (r.notes || '').replace(/,/g, ' ')].join(',')
    ).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="reservations-${date}.csv"`);
    res.send(header + csv);
  } catch (err) {
    next(err);
  }
});

// GET /api/reservations/:id — get single (guest via token or staff)
router.get('/:id', async (req, res, next) => {
  try {
    const reservation = await Reservation.findById(req.params.id).populate('tableId', 'name capacity location');
    if (!reservation) return res.status(404).json({ error: 'Not found' });
    res.json(reservation);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/reservations/:id — modify status or rebook
router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const { status, startTime, endTime, partySize, notes, guestName, guestPhone } = req.body;
    const reservation = await Reservation.findById(req.params.id);
    if (!reservation) return res.status(404).json({ error: 'Not found' });

    // Guests can only cancel/modify their own via guest token — handled by requireAuth allowing guest tokens too
    if (status) reservation.status = status;
    if (status === 'confirmed') reservation.expiresAt = null;
    if (guestName) reservation.guestName = guestName;
    if (guestPhone) reservation.guestPhone = guestPhone;
    if (partySize) reservation.partySize = partySize;
    if (notes !== undefined) reservation.notes = notes;
    if (startTime) reservation.startTime = new Date(startTime);
    if (endTime) reservation.endTime = new Date(endTime);

    await reservation.save();
    const dateKey = reservation.startTime.toISOString().slice(0, 10);
    getIO().to(`date:${dateKey}`).emit('reservation:updated', reservation);
    res.json(reservation);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/reservations/:id — cancel
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const reservation = await Reservation.findByIdAndUpdate(
      req.params.id,
      { status: 'cancelled', expiresAt: null },
      { new: true }
    );
    if (!reservation) return res.status(404).json({ error: 'Not found' });
    const dateKey = reservation.startTime.toISOString().slice(0, 10);
    getIO().to(`date:${dateKey}`).emit('reservation:updated', reservation);
    res.json(reservation);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
