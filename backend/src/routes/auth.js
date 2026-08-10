import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';
import { logAudit, getClientIp } from '../services/audit.js';
import { config } from '../config.js';

const router = Router();

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    const valid = user && (await bcrypt.compare(String(password), user.passwordHash));
    if (!valid || (user && !user.isActive)) {
      await logAudit({
        userId: user?._id?.toString() || null,
        action: 'LOGIN_FAILED',
        target: String(email).toLowerCase().trim(),
        ipAddress: getClientIp(req),
      });
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const token = jwt.sign({ id: user._id.toString(), role: user.role }, config.jwtSecret, {
      expiresIn: '12h',
    });
    await logAudit({
      userId: user._id.toString(),
      userName: user.name,
      userRole: user.role,
      action: 'LOGIN',
      target: user.email,
      ipAddress: getClientIp(req),
    });
    return res.json({ token, user: user.toSafeObject() });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', auth, (req, res) => {
  return res.json({ user: req.user.toSafeObject() });
});

export default router;
