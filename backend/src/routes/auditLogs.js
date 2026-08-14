import { Router } from 'express';
import AuditLog from '../models/AuditLog.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(auth, requireRole('admin'));

// GET /api/audit-logs?action=&search=&page=&limit=
router.get('/', async (req, res, next) => {
  try {
    const { action, search, page = 1, limit = 100 } = req.query;
    const filter = {};
    if (action) filter.action = action;
    if (search) {
      const re = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ target: re }, { userName: re }, { ipAddress: re }];
    }
    const skip = (Number(page) - 1) * Number(limit);
    const [logs, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      AuditLog.countDocuments(filter),
    ]);
    return res.json({ data: logs, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    return next(err);
  }
});

export default router;
