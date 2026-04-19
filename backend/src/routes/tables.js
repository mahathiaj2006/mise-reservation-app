const router = require('express').Router();
const Table = require('../models/Table');
const { requireAuth, requireRole } = require('../middleware/auth');

router.get('/', requireAuth, async (req, res, next) => {
  try {
    res.json(await Table.find());
  } catch (err) { next(err); }
});

router.post('/', ...requireRole('admin'), async (req, res, next) => {
  try {
    res.status(201).json(await Table.create(req.body));
  } catch (err) { next(err); }
});

router.patch('/:id', ...requireRole('admin'), async (req, res, next) => {
  try {
    const table = await Table.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!table) return res.status(404).json({ error: 'Not found' });
    res.json(table);
  } catch (err) { next(err); }
});

router.delete('/:id', ...requireRole('admin'), async (req, res, next) => {
  try {
    await Table.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
