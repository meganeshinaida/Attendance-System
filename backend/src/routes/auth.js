import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';
import { logAudit, getClientIp } from '../services/audit.js';
import { config } from '../config.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['lecturer', 'student']).default('student'),
  studentIdOrStaffId: z.string().optional().default(''),
  department: z.string().optional().default(''),
});

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }
    const { name, email, password, role, studentIdOrStaffId, department } = parsed.data;
    const normalized = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalized });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name,
      email: normalized,
      passwordHash,
      role,
      studentIdOrStaffId,
      department,
    });
    const token = jwt.sign({ id: user._id.toString(), role: user.role }, config.jwtSecret, {
      expiresIn: '12h',
    });
    await logAudit({
      userId: user._id.toString(),
      userName: user.name,
      userRole: user.role,
      action: 'REGISTER',
      target: user.email,
      ipAddress: getClientIp(req),
    });
    return res.status(201).json({ token, user: user.toSafeObject() });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, id: studentId, password, role } = req.body || {};
    const identifier = email || studentId;
    if (!identifier || !password) {
      return res.status(400).json({ message: 'ID/email and password are required' });
    }
    const lookup = String(identifier).toLowerCase().trim();
    const user = await User.findOne({
      $or: [{ email: lookup }, { studentIdOrStaffId: lookup }],
    });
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
    if (role && user.role !== role) {
      return res.status(403).json({
        message: `This account is registered as ${user.role}. Please select the "${user.role}" role to continue.`,
      });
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

const updateProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  studentIdOrStaffId: z.string().optional().default(''),
  department: z.string().optional().default(''),
});

router.put('/profile', auth, async (req, res, next) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }
    const user = req.user;
    if (parsed.data.name) user.name = parsed.data.name;
    if (parsed.data.studentIdOrStaffId !== undefined) {
      user.studentIdOrStaffId = parsed.data.studentIdOrStaffId;
    }
    if (parsed.data.department !== undefined) user.department = parsed.data.department;
    await user.save();
    await logAudit({
      userId: user._id.toString(),
      userName: user.name,
      userRole: user.role,
      action: 'PROFILE_UPDATED',
      target: user.email,
      ipAddress: getClientIp(req),
    });
    return res.json({ user: user.toSafeObject() });
  } catch (err) {
    return next(err);
  }
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

router.put('/password', auth, async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }
    const user = req.user;
    const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    user.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await user.save();
    await logAudit({
      userId: user._id.toString(),
      userName: user.name,
      userRole: user.role,
      action: 'PASSWORD_CHANGED',
      target: user.email,
      ipAddress: getClientIp(req),
    });
    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    return next(err);
  }
});

export default router;
