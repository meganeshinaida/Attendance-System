import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '../models/User.js';
import Course from '../models/Course.js';
import { auth, requireRole } from '../middleware/auth.js';
import { logAudit, getClientIp } from '../services/audit.js';
import { syncUserCourses, assignLecturer } from '../services/courseSync.js';

const router = Router();
router.use(auth, requireRole('admin'));

const userSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
  role: z.enum(['admin', 'lecturer', 'student']),
  studentIdOrStaffId: z.string().optional().default(''),
  department: z.string().optional().default(''),
  isActive: z.boolean().optional(),
  courses: z.array(z.string()).optional().default([]),
});

router.get('/', async (req, res, next) => {
  try {
    const { role, search, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (search) {
      const re = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: re }, { email: re }, { studentIdOrStaffId: re }];
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      User.countDocuments(filter),
    ]);
    return res.json({
      data: users.map((u) => ({ ...u.toSafeObject(), courseCount: (u.courses || []).length })),
      total,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate('courses', 'code name');
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = userSchema.parse(req.body || {});
    const exists = await User.findOne({ email: parsed.email.toLowerCase().trim() });
    if (exists) return res.status(409).json({ message: 'A user with this email already exists' });

    const passwordHash = await bcrypt.hash(parsed.password || 'password123', 10);
    const user = await User.create({
      name: parsed.name,
      email: parsed.email,
      passwordHash,
      role: parsed.role,
      studentIdOrStaffId: parsed.studentIdOrStaffId,
      department: parsed.department,
      isActive: parsed.isActive !== false,
    });

    if (parsed.courses.length && parsed.role === 'student') {
      await syncUserCourses(user._id, parsed.courses);
    }
    if (parsed.courses.length && parsed.role === 'lecturer') {
      for (const courseId of parsed.courses) {
        await assignLecturer(courseId, user._id);
      }
    }

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'USER_CREATE',
      target: `${parsed.role}:${parsed.email}`,
      ipAddress: getClientIp(req),
    });
    return res.status(201).json({ user: user.toSafeObject() });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
    return next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { name, email, password, role, studentIdOrStaffId, department, isActive, courses } =
      req.body || {};

    if (name) user.name = name;
    if (email) {
      const clash = await User.findOne({ email: String(email).toLowerCase().trim(), _id: { $ne: user._id } });
      if (clash) return res.status(409).json({ message: 'A user with this email already exists' });
      user.email = email;
    }
    if (password) user.passwordHash = await bcrypt.hash(password, 10);
    if (role) user.role = role;
    if (studentIdOrStaffId !== undefined) user.studentIdOrStaffId = studentIdOrStaffId;
    if (department !== undefined) user.department = department;
    if (isActive !== undefined) user.isActive = Boolean(isActive);
    await user.save();

    if (Array.isArray(courses) && user.role === 'student') {
      await syncUserCourses(user._id, courses);
    }
    if (Array.isArray(courses) && user.role === 'lecturer') {
      const oldIds = (user.courses || []).map(String);
      const newIds = courses.map(String);
      const removed = oldIds.filter((id) => !newIds.includes(id));
      const added = newIds.filter((id) => !oldIds.includes(id));
      for (const courseId of removed) {
        await assignLecturer(courseId, null);
      }
      for (const courseId of added) {
        await assignLecturer(courseId, user._id);
      }
    }

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'USER_UPDATE',
      target: `${user.role}:${user.email}`,
      ipAddress: getClientIp(req),
    });
    return res.json({ user: user.toSafeObject() });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user._id.toString() === req.userId) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }
    await user.deleteOne();
    await Course.updateMany(
      { enrolledStudents: user._id },
      { $pull: { enrolledStudents: user._id } }
    );
    await Course.updateMany({ lecturerId: user._id }, { $unset: { lecturerId: 1 } });

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'USER_DELETE',
      target: `${user.role}:${user.email}`,
      ipAddress: getClientIp(req),
    });
    return res.json({ message: 'User deleted' });
  } catch (err) {
    return next(err);
  }
});

export default router;
