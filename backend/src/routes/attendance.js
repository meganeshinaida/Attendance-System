import { Router } from 'express';
import { z } from 'zod';
import Session from '../models/Session.js';
import Course from '../models/Course.js';
import AttendanceRecord from '../models/AttendanceRecord.js';
import User from '../models/User.js';
import { auth, requireRole } from '../middleware/auth.js';
import { logAudit, getClientIp } from '../services/audit.js';
import { isIpInRange } from '../services/ipcheck.js';
import { maybeClose } from '../services/sessionService.js';

const router = Router();
router.use(auth);

// POST /api/attendance/mark — student check-in, enforced server-side by IP.
router.post('/mark', requireRole('student'), async (req, res, next) => {
  try {
    const { sessionId, qrToken } = z
      .object({ sessionId: z.string().min(1), qrToken: z.string().min(1) })
      .parse(req.body || {});

    const session = await Session.findById(sessionId).populate('courseId');
    if (!session) return res.status(404).json({ message: 'Session not found' });

    const course = session.courseId;
    const enrolled = (course?.enrolledStudents || []).map((id) => id.toString());
    if (!enrolled.includes(req.user._id.toString())) {
      return res.status(403).json({ message: 'You are not enrolled in this course' });
    }

    const clientIp = getClientIp(req);
    const allowedRange = session.allowedIpRange || '';
    const onCampus = isIpInRange(clientIp, allowedRange);

    if (!onCampus) {
      await logAudit({
        userId: req.userId,
        userName: req.user.name,
        userRole: req.user.role,
        action: 'ATTENDANCE_REJECTED_OFF_CAMPUS',
        target: `session ${session._id.toString()} (ip ${clientIp})`,
        ipAddress: clientIp,
      });
      return res.status(403).json({
        message: 'You must be connected to the campus Wi-Fi network to mark attendance.',
        code: 'NOT_ON_CAMPUS',
      });
    }

    const fresh = await maybeClose(session);
    if (fresh.status === 'closed') {
      return res.status(400).json({ message: 'This attendance session has closed.' });
    }

    const freshSession = await Session.findById(fresh._id);
    if (!freshSession.qrToken || freshSession.qrToken !== qrToken) {
      return res.status(400).json({ message: 'Invalid or expired QR code. Please scan the latest QR.' });
    }
    if (freshSession.qrExpiresAt && new Date() > freshSession.qrExpiresAt) {
      return res.status(400).json({ message: 'QR code has expired. Please wait for a new one.' });
    }

    const existing = await AttendanceRecord.findOne({
      sessionId: fresh._id,
      studentId: req.user._id,
    });
    if (existing) {
      return res.json({ record: existing.toJSON(), alreadyMarked: true });
    }

    const now = new Date();
    const presentWindowEnd = new Date(
      fresh.startTime.getTime() + fresh.presentWindowMinutes * 60 * 1000
    );
    const status = now <= presentWindowEnd ? 'present' : 'late';

    const record = await AttendanceRecord.create({
      sessionId: fresh._id,
      studentId: req.user._id,
      timestamp: now,
      status,
      deviceInfo: req.headers['user-agent'] || '',
      ipAddress: clientIp,
      source: 'self',
    });

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: `ATTENDANCE_${status.toUpperCase()}`,
      target: `session ${fresh._id.toString()}`,
      ipAddress: clientIp,
    });

    return res.status(201).json({ record: record.toJSON(), alreadyMarked: false });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
    return next(err);
  }
});

// GET /api/attendance/me — student's own attendance history + per-course percentage
router.get('/me', requireRole('student'), async (req, res, next) => {
  try {
    const records = await AttendanceRecord.find({ studentId: req.user._id })
      .sort({ timestamp: -1 })
      .populate('sessionId', 'courseId startTime endTime presentWindowMinutes');

    const perCourse = new Map();
    const history = [];

    for (const r of records) {
      const courseId = r.sessionId?.courseId?.toString() || null;
      if (courseId) {
        if (!perCourse.has(courseId)) {
          perCourse.set(courseId, { present: 0, late: 0, absent: 0, total: 0 });
        }
        const agg = perCourse.get(courseId);
        agg.total += 1;
        if (r.status === 'present') agg.present += 1;
        if (r.status === 'late') agg.late += 1;
        if (r.status === 'absent') agg.absent += 1;
      }
      history.push({
        id: r._id.toString(),
        courseId,
        sessionId: r.sessionId?._id.toString() || null,
        date: r.sessionId?.startTime || r.timestamp,
        status: r.status,
        timestamp: r.timestamp,
      });
    }

    const courses = await Course.find({ _id: { $in: req.user.courses || [] } }).select(
      'code name semester'
    );

    const summaries = courses.map((c) => {
      const agg = perCourse.get(c._id.toString()) || { present: 0, late: 0, absent: 0, total: 0 };
      const attended = agg.present + agg.late;
      const percentage = agg.total === 0 ? 0 : Math.round((attended / agg.total) * 100);
      return {
        courseId: c._id.toString(),
        code: c.code,
        name: c.name,
        semester: c.semester,
        sessionsHeld: agg.total,
        present: agg.present,
        late: agg.late,
        absent: agg.absent,
        percentage,
      };
    });

    return res.json({ history, perCourse: summaries });
  } catch (err) {
    return next(err);
  }
});

// GET /api/attendance — admin view of all records
router.get('/', requireRole('admin'), async (req, res, next) => {
  try {
    const { sessionId, studentId, courseId, status, page = 1, limit = 100 } = req.query;
    const filter = {};
    if (sessionId) filter.sessionId = sessionId;
    if (studentId) filter.studentId = studentId;
    if (status) filter.status = status;
    if (courseId) {
      const sessions = await Session.find({ courseId }).select('_id');
      filter.sessionId = { $in: sessions.map((s) => s._id) };
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [records, total] = await Promise.all([
      AttendanceRecord.find(filter)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate('studentId', 'name email studentIdOrStaffId')
        .populate('sessionId', 'courseId startTime endTime')
        .populate({ path: 'sessionId', populate: { path: 'courseId', select: 'code name' } }),
      AttendanceRecord.countDocuments(filter),
    ]);
    return res.json({
      data: records.map((r) => ({
        ...r.toJSON(),
        student: r.studentId
          ? {
              id: r.studentId._id.toString(),
              name: r.studentId.name,
              email: r.studentId.email,
              matricule: r.studentId.studentIdOrStaffId,
            }
          : null,
        course: r.sessionId?.courseId
          ? {
              id: r.sessionId.courseId._id.toString(),
              code: r.sessionId.courseId.code,
              name: r.sessionId.courseId.name,
            }
          : null,
        sessionDate: r.sessionId?.startTime || null,
      })),
      total,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/attendance/manual — lecturer/admin manually sets a student's status
router.post('/manual', requireRole('lecturer', 'admin'), async (req, res, next) => {
  try {
    const { sessionId, studentId, status } = z
      .object({
        sessionId: z.string().min(1),
        studentId: z.string().min(1),
        status: z.enum(['present', 'late', 'absent']),
      })
      .parse(req.body || {});

    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: 'Session not found' });
    if (req.user.role === 'lecturer' && session.lecturerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: you do not own this session' });
    }

    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(400).json({ message: 'Invalid student' });
    }

    const course = await Course.findById(session.courseId);
    const enrolled = (course?.enrolledStudents || []).map((id) => id.toString());
    if (!enrolled.includes(studentId)) {
      return res.status(400).json({ message: 'Student is not enrolled in this course' });
    }

    const existing = await AttendanceRecord.findOne({ sessionId, studentId });
    if (existing) {
      const prev = existing.status;
      existing.status = status;
      existing.source = 'manual';
      existing.editedBy = req.user._id;
      existing.timestamp = existing.timestamp || new Date();
      await existing.save();
      await logAudit({
        userId: req.userId,
        userName: req.user.name,
        userRole: req.user.role,
        action: 'ATTENDANCE_EDIT',
        target: `record ${existing._id.toString()} ${prev}->${status}`,
        ipAddress: getClientIp(req),
      });
      return res.json({ record: existing.toJSON() });
    }

    const record = await AttendanceRecord.create({
      sessionId,
      studentId,
      timestamp: new Date(),
      status,
      source: 'manual',
      editedBy: req.user._id,
      ipAddress: getClientIp(req),
    });
    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'ATTENDANCE_EDIT',
      target: `manual ${status} for ${student.email}`,
      ipAddress: getClientIp(req),
    });
    return res.status(201).json({ record: record.toJSON() });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
    return next(err);
  }
});

// PUT /api/attendance/:id — manual status edit by lecturer (owns session) or admin
router.put('/:id', requireRole('lecturer', 'admin'), async (req, res, next) => {
  try {
    const { status } = z
      .object({ status: z.enum(['present', 'late', 'absent']) })
      .parse(req.body || {});

    const record = await AttendanceRecord.findById(req.params.id).populate('sessionId');
    if (!record) return res.status(404).json({ message: 'Record not found' });

    if (req.user.role === 'lecturer') {
      const owner = record.sessionId?.lecturerId?.toString() === req.user._id.toString();
      if (!owner) return res.status(403).json({ message: 'Forbidden: you do not own this session' });
    }

    const prevStatus = record.status;
    record.status = status;
    record.source = 'manual';
    record.editedBy = req.user._id;
    await record.save();

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'ATTENDANCE_EDIT',
      target: `record ${record._id.toString()} ${prevStatus}->${status}`,
      ipAddress: getClientIp(req),
    });

    return res.json({ record: record.toJSON() });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
    return next(err);
  }
});

export default router;
