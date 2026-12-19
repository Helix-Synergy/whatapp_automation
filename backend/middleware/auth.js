const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async function authenticate(req, res, next) {
  const match = (req.get('Authorization') || '').match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ msg: 'A bearer token is required.' });
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) return res.status(503).json({ msg: 'Authentication is not configured.' });
  try {
    const decoded = jwt.verify(match[1], process.env.JWT_SECRET);
    const userId = decoded && decoded.user && decoded.user.id;
    if (!userId) return res.status(401).json({ msg: 'Token is not valid.' });
    const user = await User.findById(userId).select('_id');
    if (!user) return res.status(401).json({ msg: 'Account no longer exists.' });
    req.user = { id: user._id.toString() };
    return next();
  } catch (err) {
    return res.status(401).json({ msg: 'Token is not valid or has expired.' });
  }
};
