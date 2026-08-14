import { Router } from 'express';
import { z } from 'zod';
import { auth, requireRole } from '../middleware/auth.js';
import { logAudit, getClientIp } from '../services/audit.js';
import { getAllowedIpRange, setAllowedIpRange } from '../services/settings.js';

const router = Router();
router.use(auth);

router.get('/', async (req, res, next) => {
  try {
    const allowedIpRange = await getAllowedIpRange();
    return res.json({ settings: { allowedIpRange } });
  } catch (err) {
    return next(err);
  }
});

router.put('/', requireRole('admin'), async (req, res, next) => {
  try {
    const parsed = z
      .object({ allowedIpRange: z.string().min(1, 'Allowed IP range is required') })
      .parse(req.body || {});

    const prev = await getAllowedIpRange();
    const value = await setAllowedIpRange(parsed.allowedIpRange);

    await logAudit({
      userId: req.userId,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'SETTINGS_UPDATE',
      target: `allowedIpRange ${prev} -> ${value}`,
      ipAddress: getClientIp(req),
    });

    return res.json({ settings: { allowedIpRange: value } });
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
    return next(err);
  }
});

export default router;
