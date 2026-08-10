import AuditLog from '../models/AuditLog.js';

export function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (xff) {
    const first = String(xff).split(',')[0].trim();
    if (first) return first;
  }
  return req.ip || req.socket?.remoteAddress || '';
}

export async function logAudit({ userId = null, userName = '', userRole = '', action, target = '', ipAddress = '' }) {
  try {
    await AuditLog.create({ userId, userName, userRole, action, target, ipAddress });
  } catch (err) {
    console.error('[audit] failed to write log:', err.message);
  }
}
