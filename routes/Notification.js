// ================================================
// NOTIFICATIONS ROUTES
// ================================================

const express = require('express');
const router = express.Router();

// ================================================
// GET ALL NOTIFICATIONS (Frontend ke liye)
// ================================================
router.get('/', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { type } = req.query;

    let query = 'SELECT * FROM notifications WHERE is_active = 1';
    const params = [];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY created_at DESC';

    const [notifications] = await db.query(query, params);

    res.json({ success: true, data: notifications });

  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch notifications' });
  }
});

// ================================================
// GET ALL NOTIFICATIONS (Admin ke liye - inactive bhi)
// ================================================
router.get('/all', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const [notifications] = await db.query(
      'SELECT * FROM notifications ORDER BY created_at DESC'
    );
    res.json({ success: true, data: notifications });
  } catch (error) {
    console.error('Get all notifications error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch notifications' });
  }
});

// ================================================
// CREATE NOTIFICATION
// ================================================
router.post('/', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { type, title, body } = req.body;

    if (!type || !title) {
      return res.status(400).json({ success: false, error: 'Type aur Title required hain' });
    }

    const [result] = await db.query(
      'INSERT INTO notifications (type, title, body, is_active) VALUES (?, ?, ?, 1)',
      [type, title, body || '']
    );

    res.status(201).json({
      success: true,
      message: 'Notification create ho gayi!',
      id: result.insertId
    });

  } catch (error) {
    console.error('Create notification error:', error);
    res.status(500).json({ success: false, error: 'Failed to create notification' });
  }
});

// ================================================
// TOGGLE ACTIVE/INACTIVE
// ================================================
router.post('/:id/toggle', async (req, res) => {
  try {
    const db = req.app.locals.db;

    const [before] = await db.query(
      'SELECT is_active FROM notifications WHERE id = ?',
      [req.params.id]
    );

    if (!before.length) {
      return res.status(404).json({ success: false, error: 'Notification nahi mili' });
    }

    const newStatus = before[0].is_active ? 0 : 1;

    await db.query(
      'UPDATE notifications SET is_active = ? WHERE id = ?',
      [newStatus, req.params.id]
    );

    res.json({
      success: true,
      is_active: newStatus,
      message: newStatus ? '✅ Notification active!' : '⏸️ Notification inactive'
    });

  } catch (error) {
    console.error('Toggle notification error:', error);
    res.status(500).json({ success: false, error: 'Failed to toggle notification' });
  }
});

// ================================================
// DELETE NOTIFICATION
// ================================================
router.delete('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;

    await db.query('DELETE FROM notifications WHERE id = ?', [req.params.id]);

    res.json({ success: true, message: 'Notification delete ho gayi!' });

  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete notification' });
  }
});

module.exports = router;