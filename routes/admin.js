// ================================================
// SUPER ADMIN ROUTES (Manage Other Admins)
// ================================================

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');

// ✅ Allowed roles
const ALLOWED_ROLES = ['teacher', 'committee', 'super_admin'];

// ================================================
// MIDDLEWARE - Super Admin Check
// ================================================
function requireSuperAdmin(req, res, next) {
  if (!req.session || !req.session.adminId) {
    return res.status(401).json({ 
      success: false, 
      error: 'Not authenticated' 
    });
  }
  
  if (req.session.adminRole !== 'super_admin') {
    return res.status(403).json({ 
      success: false, 
      error: 'Access denied. Super Admin only.' 
    });
  }
  
  next();
}

// ================================================
// MIDDLEWARE - Any Admin Check
// ================================================
function requireAdmin(req, res, next) {
  if (!req.session || !req.session.adminId) {
    return res.status(401).json({ 
      success: false, 
      error: 'Not authenticated' 
    });
  }
  next();
}

// ================================================
// GET ALL ADMINS - Super Admin Only
// ================================================
router.get('/', requireSuperAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    const [admins] = await db.query(
      `SELECT id, username, email, full_name, role, status, 
       created_at, updated_at, last_login 
       FROM admins 
       ORDER BY created_at DESC`
    );
    
    res.json({
      success: true,
      data: admins
    });
    
  } catch (error) {
    console.error('Get admins error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch admins' 
    });
  }
});

// ================================================
// GET ACTIVITY LOGS - Super Admin Only
// ================================================
router.get('/logs/activity', requireSuperAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { page = 1, limit = 100, module = '' } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT l.*, a.username, a.full_name 
      FROM activity_logs l
      JOIN admins a ON l.admin_id = a.id
      WHERE 1=1
    `;
    const params = [];
    
    if (module) {
      query += ' AND l.module = ?';
      params.push(module);
    }
    
    query += ' ORDER BY l.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));
    
    const [logs] = await db.query(query, params);
    
    res.json({
      success: true,
      data: logs
    });
    
  } catch (error) {
    console.error('Get logs error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch activity logs' 
    });
  }
});

// ================================================
// GET SINGLE ADMIN - Super Admin Only
// ================================================
router.get('/:id', requireSuperAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    const [admins] = await db.query(
      `SELECT id, username, email, full_name, role, status, 
       created_at, updated_at, last_login 
       FROM admins WHERE id = ?`,
      [req.params.id]
    );
    
    if (admins.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Admin not found' 
      });
    }
    
    res.json({
      success: true,
      data: admins[0]
    });
    
  } catch (error) {
    console.error('Get admin error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch admin' 
    });
  }
});

// ================================================
// CREATE NEW ADMIN - ✅ SUPER ADMIN ONLY
// ================================================
router.post('/', requireSuperAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { username, email, fullName, password, role } = req.body;
    
    if (!username || !email || !fullName || !password) {
      return res.status(400).json({ 
        success: false, 
        error: 'All fields are required' 
      });
    }

    // ✅ Role validation
    const assignedRole = role || 'teacher';
    if (!ALLOWED_ROLES.includes(assignedRole)) {
      return res.status(400).json({ 
        success: false, 
        error: `Invalid role. Allowed: ${ALLOWED_ROLES.join(', ')}` 
      });
    }
    
    // Check if username or email exists
    const [existing] = await db.query(
      'SELECT id FROM admins WHERE username = ? OR email = ?',
      [username, email]
    );
    
    if (existing.length > 0) {
      return res.status(400).json({ 
        success: false, 
        error: 'Username or email already exists' 
      });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Insert new admin
    const [result] = await db.query(
      `INSERT INTO admins (username, email, password, full_name, role, status) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [username, email, hashedPassword, fullName, assignedRole, 'active']
    );
    
    // Log activity
    await db.query(
      'INSERT INTO activity_logs (admin_id, action, module, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.session.adminId, 'create', 'admin', result.insertId, `New admin created: ${username} (${assignedRole})`]
    );
    
    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      id: result.insertId
    });
    
  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create admin' 
    });
  }
});

// ================================================
// UPDATE ADMIN - Any Admin (apna account edit kar sakta hai)
// ================================================
router.put('/:id', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { username, email, fullName, role, status } = req.body;
    
    // Normal admin sirf apna account edit kar sakta hai
    if (req.session.adminRole !== 'super_admin' && req.params.id != req.session.adminId) {
      return res.status(403).json({ 
        success: false, 
        error: 'Access denied. You can only edit your own account.' 
      });
    }
    
    // Normal admin role ya status change nahi kar sakta
    if (req.session.adminRole !== 'super_admin') {
      if (role || status) {
        return res.status(403).json({ 
          success: false, 
          error: 'Access denied. Only Super Admin can change role or status.' 
        });
      }
    }

    // ✅ Role validation
    if (role && !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ 
        success: false, 
        error: `Invalid role. Allowed: ${ALLOWED_ROLES.join(', ')}` 
      });
    }
    
    // Super admin apna status inactive nahi kar sakta
    if (req.params.id == req.session.adminId && status === 'inactive') {
      return res.status(400).json({ 
        success: false, 
        error: 'Cannot deactivate your own account' 
      });
    }
    
    await db.query(
      `UPDATE admins SET
        username = COALESCE(?, username),
        email = COALESCE(?, email),
        full_name = COALESCE(?, full_name),
        role = COALESCE(?, role),
        status = COALESCE(?, status)
      WHERE id = ?`,
      [username, email, fullName, role, status, req.params.id]
    );
    
    // Log activity
    await db.query(
      'INSERT INTO activity_logs (admin_id, action, module, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.session.adminId, 'update', 'admin', req.params.id, `Admin updated (role: ${role || 'unchanged'})`]
    );
    
    res.json({
      success: true,
      message: 'Admin updated successfully'
    });
    
  } catch (error) {
    console.error('Update admin error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update admin' 
    });
  }
});

// ================================================
// RESET ADMIN PASSWORD - Any Admin (apna password reset kar sakta hai)
// ================================================
router.post('/:id/reset-password', requireAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { newPassword } = req.body;

    // Normal admin sirf apna password reset kar sakta hai
    if (req.session.adminRole !== 'super_admin' && req.params.id != req.session.adminId) {
      return res.status(403).json({ 
        success: false, 
        error: 'Access denied. You can only reset your own password.' 
      });
    }
    
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ 
        success: false, 
        error: 'Password must be at least 8 characters long' 
      });
    }
    
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await db.query(
      'UPDATE admins SET password = ? WHERE id = ?',
      [hashedPassword, req.params.id]
    );
    
    // Log activity
    await db.query(
      'INSERT INTO activity_logs (admin_id, action, module, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.session.adminId, 'update', 'admin', req.params.id, 'Password reset']
    );
    
    res.json({
      success: true,
      message: 'Password reset successfully'
    });
    
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to reset password' 
    });
  }
});

// ================================================
// DELETE ADMIN - ✅ SUPER ADMIN ONLY
// ================================================
router.delete('/:id', requireSuperAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    // Apna account delete nahi kar sakta
    if (req.params.id == req.session.adminId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Cannot delete your own account' 
      });
    }
    
    // Doosre super admin ko delete nahi kar sakta
    const [admin] = await db.query('SELECT role FROM admins WHERE id = ?', [req.params.id]);
    if (admin.length > 0 && admin[0].role === 'super_admin') {
      return res.status(400).json({ 
        success: false, 
        error: 'Cannot delete another Super Admin account' 
      });
    }
    
    await db.query('DELETE FROM admins WHERE id = ?', [req.params.id]);
    
    // Log activity
    await db.query(
      'INSERT INTO activity_logs (admin_id, action, module, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [req.session.adminId, 'delete', 'admin', req.params.id, 'Admin deleted']
    );
    
    res.json({
      success: true,
      message: 'Admin deleted successfully'
    });
    
  } catch (error) {
    console.error('Delete admin error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete admin' 
    });
  }
});

module.exports = router;