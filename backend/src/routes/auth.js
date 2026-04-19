const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { requireRole } = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    const token = jwt.sign(
      { id: user._id, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );
    res.json({ token, role: user.role, email: user.email });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me — return current user from token
router.get('/me', ...requireRole('admin', 'staff'), (req, res) => {
  res.json({ id: req.user.id, email: req.user.email, role: req.user.role });
});

// POST /api/auth/register — admin creates staff accounts
router.post('/register', ...requireRole('admin'), async (req, res, next) => {
  try {
    const { email, password, role = 'staff' } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password required' });
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ error: 'User already exists' });
    const user = await User.create({
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role,
    });
    res.status(201).json({ id: user._id, email: user.email, role: user.role });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/users — admin lists all staff/admin accounts
router.get('/users', ...requireRole('admin'), async (req, res, next) => {
  try {
    const users = await User.find({}, 'email role createdAt');
    res.json(users);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/users/:id — admin removes a user
router.delete('/users/:id', ...requireRole('admin'), async (req, res, next) => {
  try {
    if (req.user.id === req.params.id) return res.status(400).json({ error: 'Cannot delete yourself' });
    await User.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
