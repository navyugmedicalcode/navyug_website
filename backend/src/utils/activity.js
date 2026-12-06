import { ActivityLog } from '../models/requests.js';

/** Record an admin action. Never blocks or fails the request. */
export function logActivity(req, action, entity, entityId, summary) {
  const user = req.user;
  ActivityLog.create({
    user: user?._id,
    userName: user?.name || 'Public',
    role: user?.role,
    action,
    entity,
    entityId: entityId ? String(entityId) : undefined,
    summary,
    ip: req.ip,
  }).catch((err) => console.error('[activity]', err.message));
}
