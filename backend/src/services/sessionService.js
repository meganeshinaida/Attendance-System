import Session from '../models/Session.js';
import Course from '../models/Course.js';
import AttendanceRecord from '../models/AttendanceRecord.js';

/**
 * Closes a session (manual or auto). Any enrolled student without an
 * attendance record is auto-marked "absent". Idempotent.
 */
export async function closeSession(sessionId, { trigger = 'manual' } = {}) {
  const session = await Session.findById(sessionId).populate('courseId');
  if (!session) throw new Error('Session not found');
  if (session.status === 'closed') return { session, markedAbsent: 0 };

  const course = session.courseId;
  const enrolled = course?.enrolledStudents || [];
  const existing = await AttendanceRecord.find({ sessionId: session._id }).select('studentId');

  const existingIds = new Set(existing.map((r) => r.studentId.toString()));
  const toMark = enrolled.filter((id) => !existingIds.has(id.toString()));

  let markedAbsent = 0;
  if (toMark.length) {
    const now = new Date();
    const records = toMark.map((studentId) => ({
      sessionId: session._id,
      studentId,
      timestamp: now,
      status: 'absent',
      source: 'auto',
      ipAddress: '',
    }));
    const result = await AttendanceRecord.insertMany(records, { ordered: false });
    markedAbsent = result.length;
  }

  session.status = 'closed';
  session.endedAt = new Date();
  session.trigger = trigger;
  await session.save();

  return { session, markedAbsent };
}

/**
 * If a session's endTime has passed but it is still active, close it.
 * Returns the session either way.
 */
export async function maybeClose(session) {
  if (session.status === 'active' && new Date() >= new Date(session.endTime)) {
    await closeSession(session._id, { trigger: 'auto' });
    return Session.findById(session._id).populate('courseId');
  }
  return session;
}

export async function closeAllExpired() {
  const expired = await Session.find({
    status: 'active',
    endTime: { $lte: new Date() },
  }).select('_id');
  for (const s of expired) {
    await closeSession(s._id, { trigger: 'auto' });
  }
  return expired.length;
}
