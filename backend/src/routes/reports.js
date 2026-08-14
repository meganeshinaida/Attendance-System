import { Router } from 'express';
import Session from '../models/Session.js';
import AttendanceRecord from '../models/AttendanceRecord.js';
import Course from '../models/Course.js';
import { auth, requireRole } from '../middleware/auth.js';
import { logAudit, getClientIp } from '../services/audit.js';

const router = Router();
router.use(auth, requireRole('admin', 'lecturer'));

async function buildFilter(req) {
  const { courseId, from, to, sessionId } = req.query;
  const filter = {};

  const sessionFilter = {};
  if (courseId) sessionFilter.courseId = courseId;
  if (req.user.role === 'lecturer') sessionFilter.lecturerId = req.user._id;
  if (from || to) {
    sessionFilter.startTime = {};
    if (from) sessionFilter.startTime.$gte = new Date(from);
    if (to) sessionFilter.startTime.$lte = new Date(new Date(to).getTime() + 24 * 60 * 60 * 1000 - 1);
  }
  if (sessionId) {
    filter.sessionId = sessionId;
  } else {
    const sessions = await Session.find(sessionFilter).select('_id');
    filter.sessionId = { $in: sessions.map((s) => s._id) };
  }
  return filter;
}

async function loadData(req) {
  const filter = await buildFilter(req);
  const records = await AttendanceRecord.find(filter)
    .sort({ timestamp: 1 })
    .populate('studentId', 'name email studentIdOrStaffId')
    .populate({ path: 'sessionId', populate: { path: 'courseId', select: 'code name semester' } });

  const stats = { total: records.length, present: 0, late: 0, absent: 0 };
  const sessionIds = new Set();
  for (const r of records) {
    stats[r.status] += 1;
    sessionIds.add(r.sessionId?._id?.toString());
  }
  stats.sessionCount = sessionIds.size;
  const attended = stats.present + stats.late;
  stats.rate = stats.total === 0 ? 0 : Math.round((attended / stats.total) * 100);

  const rows = records.map((r) => ({
    date: r.sessionId?.startTime || r.timestamp,
    course: r.sessionId?.courseId?.name || '—',
    code: r.sessionId?.courseId?.code || '—',
    student: r.studentId?.name || '—',
    matricule: r.studentId?.studentIdOrStaffId || '—',
    status: r.status,
    time: r.timestamp,
    ip: r.ipAddress,
  }));

  return { stats, rows };
}

async function exportPdf(req, res, rows, stats, courseLabel) {
  const PDFDocument = (await import('pdfkit')).default;
  const doc = new PDFDocument({ size: 'A4', margin: 36 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="yibs-attendance-${Date.now()}.pdf"`
  );
  doc.pipe(res);

  doc.fontSize(16).fillColor('#192F59').text('YIBS Attendance Report', { align: 'center' });
  doc.moveDown(0.3);
  doc.fontSize(10).fillColor('#3e484f').text(`Course: ${courseLabel}`, { align: 'center' });
  doc
    .fontSize(9)
    .fillColor('#3e484f')
    .text(
      `Generated ${new Date().toLocaleString()}  ·  Present ${stats.present} · Late ${stats.late} · Absent ${stats.absent} · Rate ${stats.rate}%`,
      { align: 'center' }
    );
  doc.moveDown(0.8);

  const header = ['#', 'Date', 'Student', 'Matricule', 'Status', 'Time'];
  const widths = [24, 82, 150, 72, 58, 82];
  const tableTop = doc.y;
  const rowHeight = 18;

  const drawRow = (y, cells, isHeader) => {
    doc.fontSize(isHeader ? 9 : 8.5);
    doc.fillColor(isHeader ? '#ffffff' : '#192F59');
    if (isHeader) doc.rect(36, y, 523, rowHeight).fill('#1EA7E0');
    let x = 36;
    cells.forEach((cell, i) => {
      doc.text(String(cell).slice(0, 40), x + 4, y + 5, { width: widths[i] - 8 });
      x += widths[i];
    });
  };

  drawRow(tableTop, header, true);
  let y = tableTop + rowHeight;
  rows.forEach((r, idx) => {
    if (y > 780) {
      doc.addPage();
      y = 36;
      drawRow(y, header, true);
      y += rowHeight;
    }
    const cells = [
      idx + 1,
      new Date(r.date).toLocaleDateString(),
      r.student,
      r.matricule,
      r.status.toUpperCase(),
      new Date(r.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ];
    if (idx % 2 === 1) doc.rect(36, y, 523, rowHeight).fill('#f1f3ff');
    drawRow(y, cells, false);
    y += rowHeight;
  });

  doc.end();
}

async function exportXlsx(req, res, rows, stats, courseLabel) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Attendance');

  ws.columns = [
    { header: 'Date', key: 'date', width: 14 },
    { header: 'Course', key: 'course', width: 30 },
    { header: 'Code', key: 'code', width: 10 },
    { header: 'Student', key: 'student', width: 24 },
    { header: 'Matricule', key: 'matricule', width: 14 },
    { header: 'Status', key: 'status', width: 10 },
    { header: 'Time', key: 'time', width: 12 },
    { header: 'IP Address', key: 'ip', width: 18 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1EA7E0' } };

  for (const r of rows) {
    ws.addRow({
      date: new Date(r.date).toLocaleDateString(),
      course: r.course,
      code: r.code,
      student: r.student,
      matricule: r.matricule,
      status: r.status.toUpperCase(),
      time: new Date(r.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ip: r.ip,
    });
  }

  ws.addRow({});
  ws.addRow({ course: `Summary — ${courseLabel}` });
  ws.addRow({ student: 'Present', course: stats.present });
  ws.addRow({ student: 'Late', course: stats.late });
  ws.addRow({ student: 'Absent', course: stats.absent });
  ws.addRow({ student: 'Attendance rate', course: `${stats.rate}%` });

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="yibs-attendance-${Date.now()}.xlsx"`
  );
  await wb.xlsx.write(res);
  res.end();
}

// GET /api/reports?courseId=&from=&to= — filtered records + summary
router.get('/', async (req, res, next) => {
  try {
    const { stats, rows } = await loadData(req);
    return res.json({ stats, records: rows });
  } catch (err) {
    return next(err);
  }
});

// GET /api/reports/export?format=pdf|xlsx&courseId=&from=&to=
router.get('/export', async (req, res, next) => {
  try {
    const { format, courseId } = req.query;
    const { stats, rows } = await loadData(req);

    let courseLabel = 'All courses';
    if (courseId) {
      const course = await Course.findById(courseId).select('code name');
      if (course) courseLabel = `${course.code} — ${course.name}`;
    }

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'REPORT_EXPORT',
      target: `${format || 'xlsx'} ${courseLabel}`,
      ipAddress: getClientIp(req),
    });

    if (format === 'pdf') return exportPdf(req, res, rows, stats, courseLabel);
    return exportXlsx(req, res, rows, stats, courseLabel);
  } catch (err) {
    return next(err);
  }
});

export default router;
