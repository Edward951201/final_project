const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_TTL = '7d';
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

exports.validateRegister = ({ name, email, password } = {}) => {
  const errors = [];
  if (typeof name !== 'string' || !name.trim()) errors.push('name is required');
  else if (name.trim().length > 50) errors.push('name must be at most 50 characters');
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) errors.push('a valid email is required');
  if (typeof password !== 'string' || password.length < 8) errors.push('password must be at least 8 characters');
  else if (password.length > 72) errors.push('password must be at most 72 characters');
  return errors;
};

exports.register = async (req, res) => {
  const errors = exports.validateRegister(req.body);
  if (errors.length) return res.status(400).json({ error: 'Validation failed', details: errors });

  const email = req.body.email.trim().toLowerCase();
  if (await User.exists({ email })) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 10);
  try {
    const user = await User.create({ name: req.body.name.trim(), email, passwordHash });
    return res.status(201).json(user);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Email already registered' });
    throw err;
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  const valid = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: TOKEN_TTL });
  return res.json({ token, user });
};

exports.me = async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  return res.json(user);
};
