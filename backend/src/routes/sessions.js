import { Router } from 'express';
import { z } from 'zod';
import Session from '../models/Session.js';
import Course from '../models/Course.js';
import AttendanceRecord from '../models/AttendanceRecord.js';
import User from '../models/User.js';
import { auth, requireRole } from '../middleware/auth.js';
import { logAudit, getClientIp } from '../services/audit.js';
import { getAllowedIpRange } from '../services/settings.js';
import { closeSession, maybeClose } from '../services/sessionService.js';
import { io } from '../index.js';

const router = Router();
router.use(auth);

const startSchema = z.object({
  courseId: z.string().min(1, 'Course is required'),
  durationMinutes: z.number().int().min(1, 'Duration must be at least 1 minute'),
  presentWindowMinutes: z
    .number()
    .int()
    .min(0, 'Present window must be 0 or more minutes'),
});

function isOwner(session, user) {
  return user.role === 'admin' || session.lecturerId.toString() === user._id.toString();
}

function canViewCourse(course, user) {
  if (user.role === 'admin') return true;
  if (user.role === 'lecturer') return course.lecturerId?.toString() === user._id.toString();
  if (user.role === 'student') {
    return (course.enrolledStudents || []).some((id) => id.toString() === user._id.toString());
  }
  return false;
}

// GET /api/sessions — lecturer: own; admin: all
router.get('/', requireRole('lecturer', 'admin'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === 'lecturer') filter.lecturerId = req.user._id;
    const { status, courseId } = req.query;
    if (status) filter.status = status;
    if (courseId) filter.courseId = courseId;

    const sessions = await Session.find(filter)
      .sort({ createdAt: -1 })
      .populate('courseId', 'code name');
    const data = sessions.map((s) => ({
      ...s.toJSON(),
      course: s.courseId ? { id: s.courseId._id, code: s.courseId.code, name: s.courseId.name } : null,
      ended: s.status === 'closed',
    }));
    return res.json({ data });
  } catch (err) {
    return next(err);
  }
});

// GET /api/sessions/active — lecturer: any active session for their courses;
// student: active sessions for enrolled courses (drives the Mark Present button)
router.get('/active', async (req, res, next) => {
  try {
    const filter = { status: 'active' };
    if (req.user.role === 'lecturer') {
      const courses = await Course.find({ lecturerId: req.user._id }).select('_id');
      filter.courseId = { $in: courses.map((c) => c._id) };
    }
    if (req.user.role === 'student') {
      filter.courseId = { $in: req.user.courses || [] };
    }

    const sessions = await Session.find(filter)
      .populate('courseId', 'code name semester')
      .sort({ startTime: 1 });
    const out = [];
    for (const s of sessions) {
      const fresh = await maybeClose(s);
      if (fresh.status === 'closed') continue;
      out.push({
        ...fresh.toJSON(),
        course: fresh.courseId
          ? { id: fresh.courseId._id, code: fresh.courseId.code, name: fresh.courseId.name, semester: fresh.courseId.semester }
          : null,
        presentWindowEnd: new Date(
          new Date(fresh.startTime).getTime() + fresh.presentWindowMinutes * 60 * 1000
        ),
        secondsRemaining: Math.max(0, Math.floor((new Date(fresh.endTime) - new Date()) / 1000)),
      });
    }
    return res.json({ data: out });
  } catch (err) {
    return next(err);
  }
});

// GET /api/sessions/:id — full roster for lecturer/admin
router.get('/:id', requireRole('lecturer', 'admin'), async (req, res, next) => {
  try {
    let session = await Session.findById(req.params.id).populate('courseId');
    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (!isOwner(session, req.user)) {
      return res.status(403).json({ message: 'Forbidden: you do not own this session' });
    }
    session = await maybeClose(session);

    const course = session.courseId;
    const students = await User.find({ _id: { $in: course?.enrolledStudents || [] } }).select(
      'name email studentIdOrStaffId'
    );
    const records = await AttendanceRecord.find({ sessionId: session._id }).select(
      'studentId status timestamp ipAddress source'
    );
    const recordByStudent = new Map(records.map((r) => [r.studentId.toString(), r]));

    const roster = students.map((s) => {
      const rec = recordByStudent.get(s._id.toString());
      return {
        studentId: s._id.toString(),
        name: s.name,
        email: s.email,
        matricule: s.studentIdOrStaffId,
        status: rec ? rec.status : 'pending',
        timestamp: rec?.timestamp || null,
        ipAddress: rec?.ipAddress || '',
        source: rec?.source || null,
      };
    });

    const present = roster.filter((r) => r.status === 'present').length;
    const late = roster.filter((r) => r.status === 'late').length;
    const absent = roster.filter((r) => r.status === 'absent').length;

    return res.json({
      session: session.toJSON(),
      course: course
        ? { id: course._id.toString(), code: course.code, name: course.name, semester: course.semester }
        : null,
      stats: {
        totalEnrolled: roster.length,
        present,
        late,
        absent,
        pending: roster.length - present - late - absent,
      },
      roster,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/sessions — lecturer starts a timed session
router.post('/', requireRole('lecturer', 'admin'), async (req, res, next) => {
  try {
    const parsed = startSchema.parse(req.body || {});
    if (parsed.presentWindowMinutes > parsed.durationMinutes) {
      return res
        .status(400)
        .json({ message: 'Present window cannot exceed total duration' });
    }

    const course = await Course.findById(parsed.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (req.user.role === 'lecturer' && course.lecturerId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: you do not teach this course' });
    }

    const active = await Session.findOne({
      courseId: course._id,
      status: 'active',
    });
    if (active) {
      return res.status(409).json({ message: 'A session is already active for this course' });
    }

    const now = new Date();
    const session = await Session.create({
      courseId: course._id,
      lecturerId: req.user._id,
      startTime: now,
      endTime: new Date(now.getTime() + parsed.durationMinutes * 60 * 1000),
      presentWindowMinutes: parsed.presentWindowMinutes,
      status: 'active',
      allowedIpRange: await getAllowedIpRange(),
    });

    session.generateQrToken(15);
    await session.save();

    io.to(`course:${course._id}`).emit('qr-update', {
      sessionId: session._id.toString(),
      courseId: course._id.toString(),
      token: session.qrToken,
      expiresAt: session.qrExpiresAt,
    });

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'SESSION_START',
      target: `${course.code} (${parsed.durationMinutes}min, window ${parsed.presentWindowMinutes}min)`,
      ipAddress: getClientIp(req),
    });

    return res.status(201).json({ session: session.toJSON() });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
    return next(err);
  }
});

// POST /api/sessions/:id/close — manual close
router.post('/:id/close', requireRole('lecturer', 'admin'), async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (!isOwner(session, req.user)) {
      return res.status(403).json({ message: 'Forbidden: you do not own this session' });
    }
    if (session.status === 'closed') {
      return res.status(400).json({ message: 'Session is already closed' });
    }

    const { session: closed, markedAbsent } = await closeSession(session._id, { trigger: 'manual' });

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'SESSION_END',
      target: `session ${closed._id.toString()} (${markedAbsent} auto-absent)`,
      ipAddress: getClientIp(req),
    });

    return res.json({ session: closed.toJSON(), markedAbsent });
  } catch (err) {
    return next(err);
  }
});

// POST /api/sessions/:id/qr — rotate QR token (lecturer only)
router.post('/:id/qr', requireRole('lecturer', 'admin'), async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (!isOwner(session, req.user)) {
      return res.status(403).json({ message: 'Forbidden: you do not own this session' });
    }
    if (session.status !== 'active') {
      return res.status(400).json({ message: 'Session is not active' });
    }
    const ttl = Number(req.body?.ttl) || 15;
    const { token, expiresAt } = session.generateQrToken(ttl);
    await session.save();

    io.to(`course:${session.courseId}`).emit('qr-update', {
      sessionId: session._id.toString(),
      courseId: session.courseId.toString(),
      token,
      expiresAt,
    });

    return res.json({ token, expiresAt, sessionId: session._id.toString() });
  } catch (err) {
    return next(err);
  }
});

export default router;
