import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Course from '../models/Course.js';
import SystemSetting from '../models/SystemSetting.js';
import { connectDb } from '../db.js';
import { config } from '../config.js';
import { users as seedUsers, courses as seedCourses, DEFAULT_PASSWORD } from './seedData.js';

async function runSeed({ reset = false } = {}) {
  await connectDb();

  if (reset) {
    console.log('[seed] resetting database...');
    await Promise.all([
      User.deleteMany({}),
      Course.deleteMany({}),
      SystemSetting.deleteMany({}),
    ]);
  }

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

    if (lecturer) {
      await User.updateOne({ _id: lecturer._id }, { $addToSet: { courses: course._id } });
    }
    for (const sid of students) {
      await User.updateOne({ _id: sid }, { $addToSet: { courses: course._id } });
    }
  }

  await SystemSetting.findOneAndUpdate(
    { key: 'allowedIpRange' },
    { $setOnInsert: { value: config.allowedIpRange } },
    { new: true, upsert: true }
  );

  const [userCount, courseCount] = await Promise.all([
    User.countDocuments({}),
    Course.countDocuments({}),
  ]);

  console.log(`[seed] done. ${userCount} users, ${courseCount} courses.`);
  console.log(`[seed] default password for all seeded accounts: ${DEFAULT_PASSWORD}`);
  console.log(`[seed] admin@yibs.edu.cm | lecturer1@yibs.edu.cm | student1@yibs.edu.cm`);
  await mongoose.disconnect();
}

const reset = process.argv.includes('--reset');
runSeed({ reset })
  .catch(async (err) => {
    console.error('[seed] failed:', err);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
