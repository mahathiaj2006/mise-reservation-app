const router = require('express').Router();
const TimeSlot = require('../models/TimeSlot');
const { requireAuth, requireRole } = require('../middleware/auth');

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter = req.query.dayOfWeek !== undefined ? { dayOfWeek: req.query.dayOfWeek } : {};
    res.json(await TimeSlot.find(filter).sort({ dayOfWeek: 1, time: 1 }));
  } catch (err) { next(err); }
});

router.post('/', ...requireRole('admin'), async (req, res, next) => {
  try {
    res.status(201).json(await TimeSlot.create(req.body));
  } catch (err) { next(err); }
});

router.patch('/:id', ...requireRole('admin'), async (req, res, next) => {
  try {
    const slot = await TimeSlot.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!slot) return res.status(404).json({ error: 'Not found' });
    res.json(slot);
  } catch (err) { next(err); }
});

router.delete('/:id', ...requireRole('admin'), async (req, res, next) => {
  try {
    await TimeSlot.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
