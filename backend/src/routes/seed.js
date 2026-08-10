import { Router } from 'express';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Course from '../models/Course.js';
import SystemSetting from '../models/SystemSetting.js';
import { auth, requireRole } from '../middleware/auth.js';
import { config } from '../config.js';
import { users as seedUsers, courses as seedCourses, DEFAULT_PASSWORD } from '../seed/seedData.js';

const router = Router();

// Dev-only endpoint to (re)seed sample data. Disabled in production.
if (process.env.NODE_ENV === 'production') {
  router.all('*', (req, res) => res.status(404).json({ message: 'Not found' }));
} else {
  router.post('/', auth, requireRole('admin'), async (req, res, next) => {
    try {
      const byEmail = new Map();
      for (const u of seedUsers) {
        const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
        const user = await User.findOneAndUpdate(
          { email: u.email },
          {
            $setOnInsert: {
              name: u.name,
              role: u.role,
              studentIdOrStaffId: u.studentIdOrStaffId,
              department: u.department,
              isActive: true,
            },
            $set: { passwordHash },
          },
          { new: true, upsert: true }
        );
        byEmail.set(u.email, user);
      }

      for (const c of seedCourses) {
        const lecturer = byEmail.get(c.lecturerEmail);
        const students = (c.students || []).map((e) => byEmail.get(e)?._id).filter(Boolean);
        const course = await Course.findOneAndUpdate(
          { code: c.code },
          {
            $setOnInsert: {
              name: c.name,
              semester: c.semester,
              lecturerId: lecturer?._id || null,
              enrolledStudents: students,
            },
          },
          { new: true, upsert: true }
        );
        if (lecturer) await User.updateOne({ _id: lecturer._id }, { $addToSet: { courses: course._id } });
        for (const sid of students) await User.updateOne({ _id: sid }, { $addToSet: { courses: course._id } });
      }

      await SystemSetting.findOneAndUpdate(
        { key: 'allowedIpRange' },
        { $setOnInsert: { value: config.allowedIpRange } },
        { new: true, upsert: true }
      );

      return res.json({ message: `Seeded sample data. Password: ${DEFAULT_PASSWORD}` });
    } catch (err) {
      return next(err);
    }
  });
}

export default router;
