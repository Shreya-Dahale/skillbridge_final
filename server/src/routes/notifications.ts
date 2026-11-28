import { Router } from 'express';
import type { Response } from 'express';
import { createUserClient } from '../config/supabase.js';
import { authenticate } from '../middleware/auth.js';
import type { AuthRequest, Notification } from '../types/index.js';

const router = Router();

router.use(authenticate);

/**
 * GET /api/notifications
 * Get the authenticated user's notifications.
 */
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const userClient = createUserClient(req.accessToken!);

    const unreadOnly = req.query.unreadOnly === 'true';
    const rawLimit = Number(req.query.limit ?? 20);
    const rawOffset = Number(req.query.offset ?? 0);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(1, Math.trunc(rawLimit)), 100)
      : 20;
    const offset = Number.isFinite(rawOffset) ? Math.max(0, Math.trunc(rawOffset)) : 0;

    let query = userClient
      .from('notifications')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (unreadOnly) {
      query = query.eq('is_read', false);
    }

    const { data, count, error } = await query;

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    res.json({
      notifications: (data as Notification[]) ?? [],
      total: count ?? 0,
    });
  } catch (err) {
    console.error('Get notifications error:', err);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

/**
 * GET /api/notifications/unread-count
 * Get the count of unread notifications for the authenticated user.
 */
router.get(
  '/unread-count',
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const userClient = createUserClient(req.accessToken!);

      const { count, error } = await userClient
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      res.json({ unreadCount: count ?? 0 });
    } catch (err) {
      console.error('Get unread notification count error:', err);
      res.status(500).json({ error: 'Failed to fetch unread notification count' });
    }
  }
);

/**
 * PUT /api/notifications/read-all
 * Mark all notifications as read for the authenticated user.
 */
router.put(
  '/read-all',
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const userClient = createUserClient(req.accessToken!);

      const { data, error } = await userClient
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false)
        .select('id');

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      res.json({
        message: 'All notifications marked as read',
        updatedCount: data?.length ?? 0,
      });
    } catch (err) {
      console.error('Mark all notifications read error:', err);
      res.status(500).json({ error: 'Failed to mark notifications as read' });
    }
  }
);

/**
 * PUT /api/notifications/:id/read
 * Mark a specific notification as read.
 */
router.put(
  '/:id/read',
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const userClient = createUserClient(req.accessToken!);

      const { data, error } = await userClient
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .eq('user_id', userId)
        .select('*')
        .maybeSingle<Notification>();

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }

      if (!data) {
        res.status(404).json({ error: 'Notification not found' });
        return;
      }

      res.json({ notification: data });
    } catch (err) {
      console.error('Mark notification read error:', err);
      res.status(500).json({ error: 'Failed to mark notification as read' });
    }
  }
);

export default router;
