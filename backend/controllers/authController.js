const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const createToken = (user) => jwt.sign(
  { user: { id: user.id } },
  process.env.JWT_SECRET,
  { expiresIn: '1d' }
);

exports.register = async (req, res) => {
  const { name, email, password } = req.body || {};
  try {
    if (!name || !email || typeof password !== 'string' || password.length < 12) {
      return res.status(400).json({ msg: 'Name, valid email, and a password of at least 12 characters are required.' });
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ msg: 'A valid email address is required.' });
    }
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(409).json({ msg: 'User already exists' });
    const user = new User({ name: String(name).trim(), email: normalizedEmail, password: await bcrypt.hash(password, 12) });
    await user.save();
    return res.status(201).json({ token: createToken(user), user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    console.error('Registration failed:', err.message);
    return res.status(500).json({ msg: 'Server error' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  try {
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({ msg: 'Email and password are required.' });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ msg: 'Invalid credentials' });
    return res.json({ token: createToken(user), user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    console.error('Login failed:', err.message);
    return res.status(500).json({ msg: 'Server error' });
  }
};

exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(401).json({ msg: 'Account no longer exists.' });
    return res.json(user);
  } catch (err) {
    console.error('User lookup failed:', err.message);
    return res.status(500).json({ msg: 'Server error' });
  }
};
