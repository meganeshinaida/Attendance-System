import { Router } from 'express';
import { z } from 'zod';
import Course from '../models/Course.js';
import User from '../models/User.js';
import { auth, requireRole } from '../middleware/auth.js';
import { logAudit, getClientIp } from '../services/audit.js';
import { syncUserCourses, assignLecturer } from '../services/courseSync.js';

const router = Router();
router.use(auth);

const courseSchema = z.object({
  code: z.string().min(2, 'Course code is required'),
  name: z.string().min(2, 'Course name is required'),
  lecturerId: z.string().optional().nullable(),
  semester: z.string().optional().default(''),
  enrolledStudents: z.array(z.string()).optional().default([]),
});

function attachUser(list) {
  return User.find({ _id: { $in: list } })
    .select('name email role studentIdOrStaffId')
    .then((users) => users.map((u) => u.toSafeObject()));
}

async function decorate(courses, includeEnrolled = false) {
  const lecturerIds = [...new Set(courses.map((c) => c.lecturerId?.toString()).filter(Boolean))];
  const lecturers = await User.find({ _id: { $in: lecturerIds } }).select('name email');
  const lecturerMap = Object.fromEntries(lecturers.map((l) => [l._id.toString(), l]));

  return Promise.all(
    courses.map(async (c) => {
      const base = {
        id: c._id.toString(),
        code: c.code,
        name: c.name,
        semester: c.semester,
        lecturerId: c.lecturerId ? c.lecturerId.toString() : null,
        lecturer: c.lecturerId ? lecturerMap[c.lecturerId.toString()]?.name || null : null,
        enrolledCount: c.enrolledStudents?.length || 0,
      };
      if (includeEnrolled && c.enrolledStudents?.length) {
        base.enrolledStudents = await attachUser(c.enrolledStudents);
      } else {
        base.enrolledStudents = (c.enrolledStudents || []).map(String);
      }
      return base;
    })
  );
}

// GET /api/courses — admin: all; lecturer: assigned; student: enrolled
router.get('/', async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'lecturer') filter = { lecturerId: req.user._id };
    if (req.user.role === 'student') filter = { enrolledStudents: req.user._id };
    const { search, semester } = req.query;
    if (search) {
      const re = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ code: re }, { name: re }];
    }
    if (semester) filter.semester = semester;

    const courses = await Course.find(filter).sort({ code: 1 });
    return res.json({ data: await decorate(courses) });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    const [decorated] = await decorate([course], true);
    return res.json({ course: decorated });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = courseSchema.parse(req.body || {});
    const exists = await Course.findOne({ code: parsed.code.toUpperCase().trim() });
    if (exists) return res.status(409).json({ message: 'A course with this code already exists' });

    const course = await Course.create({
      code: parsed.code,
      name: parsed.name,
      semester: parsed.semester,
      enrolledStudents: parsed.enrolledStudents.map((id) => String(id)),
    });

    if (parsed.lecturerId) await assignLecturer(course._id, parsed.lecturerId);
    for (const sid of parsed.enrolledStudents) {
      await syncUserCourses(sid, [...(await getStudentCourseIds(sid)), course._id.toString()]);
    }

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'COURSE_CREATE',
      target: `${parsed.code} ${parsed.name}`,
      ipAddress: getClientIp(req),
    });
    const [decorated] = await decorate([course], true);
    return res.status(201).json({ course: decorated });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
    return next(err);
  }
});

async function getStudentCourseIds(studentId) {
  const student = await User.findById(studentId).select('courses');
  return (student?.courses || []).map((c) => c.toString());
}

router.put('/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const { code, name, semester, lecturerId, enrolledStudents } = req.body || {};
    if (code) {
      const clash = await Course.findOne({ code: String(code).toUpperCase().trim(), _id: { $ne: course._id } });
      if (clash) return res.status(409).json({ message: 'A course with this code already exists' });
      course.code = code;
    }
    if (name) course.name = name;
    if (semester !== undefined) course.semester = semester;
    await course.save();

    if (lecturerId !== undefined) await assignLecturer(course._id, lecturerId);

    if (Array.isArray(enrolledStudents)) {
      const nextIds = [...new Set(enrolledStudents.map(String))];
      const prevIds = (course.enrolledStudents || []).map(String);
      const removed = prevIds.filter((id) => !nextIds.includes(id));
      const added = nextIds.filter((id) => !prevIds.includes(id));

      for (const sid of removed) {
        const ids = await getStudentCourseIds(sid);
        await syncUserCourses(sid, ids.filter((id) => id !== course._id.toString()));
      }
      for (const sid of added) {
        const ids = await getStudentCourseIds(sid);
        await syncUserCourses(sid, [...ids, course._id.toString()]);
      }
      course.enrolledStudents = nextIds;
      await course.save();
    }

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'COURSE_UPDATE',
      target: `${course.code} ${course.name}`,
      ipAddress: getClientIp(req),
    });
    const [decorated] = await decorate([course], true);
    return res.json({ course: decorated });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    await User.updateMany({ courses: course._id }, { $pull: { courses: course._id } });
    await course.deleteOne();

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'COURSE_DELETE',
      target: `${course.code} ${course.name}`,
      ipAddress: getClientIp(req),
    });
    return res.json({ message: 'Course deleted' });
  } catch (err) {
    return next(err);
  }
});

export default router;
