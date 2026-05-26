// ================================================
// AUTHENTICATION ROUTES - BCRYPT + PLAIN TEXT SUPPORT
// ================================================

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');

// ✅ Role Permissions - Har role ke allowed pages
const ROLE_PERMISSIONS = {
  super_admin: ['dashboard', 'admission', 'hiring', 'alumni', 'super-admin'],
  teacher:     ['dashboard', 'admission'],
  committee:   ['dashboard', 'hiring'],
};

// ================================================
// ACTIVITY LOG HELPER (Non-blocking)
// ================================================
async function logActivity(db, adminId, action, module, recordId, description, ipAddress = null) {
  try {
    if (!adminId) {
      console.warn('No adminId provided for activity log');
      return;
    }
    
    await db.query(
      'INSERT INTO activity_logs (admin_id, action, module, record_id, description, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
      [adminId, action, module, recordId, description, ipAddress]
    );
  } catch (error) {
    console.error('Activity log error:', error);
  }
}

// ================================================
// LOGIN - Bcrypt + Plain Text Support
// ================================================
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        error: 'Username and password are required' 
      });
    }
    
    const db = req.app.locals.db;
    
    // Find admin by username
    const [admins] = await db.query(
      'SELECT * FROM admins WHERE username = ? AND status = ?',
      [username, 'active']
    );
    
    if (admins.length === 0) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid credentials' 
      });
    }
    
    const admin = admins[0];
    
    // ✅ BCRYPT + PLAIN TEXT DONO SUPPORT
    let isValidPassword = false;
    if (admin.password.startsWith('$2')) {
      isValidPassword = await bcrypt.compare(password, admin.password);
    } else {
      isValidPassword = (password === admin.password);
      
      // ✅ Auto-upgrade plain text to hash
      if (isValidPassword) {
        const hashed = await bcrypt.hash(password, 10);
        await db.query('UPDATE admins SET password = ? WHERE id = ?', [hashed, admin.id]);
      }
    }
    
    if (!isValidPassword) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid credentials' 
      });
    }
    
    // Update last login
    await db.query(
      'UPDATE admins SET last_login = NOW() WHERE id = ?',
      [admin.id]
    );
    
    // Create session
    req.session.adminId       = admin.id;
    req.session.adminUsername = admin.username;
    req.session.adminName     = admin.full_name;
    req.session.adminRole     = admin.role;
    req.session.adminEmail    = admin.email;
    
    // Log activity
    await logActivity(db, admin.id, 'login', 'admin', admin.id, 'Admin logged in', req.ip);

    // ✅ Permissions get karo
    const permissions = ROLE_PERMISSIONS[admin.role] || ['dashboard'];

    // ✅ Role ke mutabiq redirect
    let redirectTo = '/admin/dashboard';
    if (admin.role === 'teacher')   redirectTo = '/admin/admission';
    if (admin.role === 'committee') redirectTo = '/admin/hiring';
    
    res.json({
      success: true,
      message: 'Login successful',
      redirectTo,
      admin: {
        id:          admin.id,
        username:    admin.username,
        name:        admin.full_name,
        email:       admin.email,
        role:        admin.role,
        permissions  // ✅ Frontend sidebar ke liye
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Login failed. Please try again.' 
    });
  }
});

// ================================================
// LOGOUT
// ================================================
router.post('/logout', (req, res) => {
  if (req.session) {
    req.session.destroy(err => {
      if (err) {
        return res.status(500).json({ 
          success: false, 
          error: 'Logout failed' 
        });
      }
      res.clearCookie('connect.sid');
      res.json({ 
        success: true, 
        message: 'Logged out successfully' 
      });
    });
  } else {
    res.json({ 
      success: true, 
      message: 'Already logged out' 
    });
  }
});

// ================================================
// CHECK SESSION - ✅ Permissions bhi return karo
// ================================================
router.get('/check', (req, res) => {
  if (req.session && req.session.adminId) {
    const permissions = ROLE_PERMISSIONS[req.session.adminRole] || ['dashboard'];
    res.json({
      success: true,
      authenticated: true,
      admin: {
        id:          req.session.adminId,
        username:    req.session.adminUsername,
        name:        req.session.adminName,
        email:       req.session.adminEmail,
        role:        req.session.adminRole,
        permissions  // ✅ Frontend sidebar isko use karega
      }
    });
  } else {
    res.json({
      success: true,
      authenticated: false
    });
  }
});

// ================================================
// CHANGE PASSWORD
// ================================================
router.post('/change-password', async (req, res) => {
  try {
    if (!req.session || !req.session.adminId) {
      return res.status(401).json({ 
        success: false, 
        error: 'Not authenticated' 
      });
    }
    
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        success: false, 
        error: 'Current and new passwords are required' 
      });
    }
    
    if (newPassword.length < 4) {
      return res.status(400).json({ 
        success: false, 
        error: 'New password must be at least 4 characters long' 
      });
    }
    
    const db = req.app.locals.db;
    
    const [admins] = await db.query(
      'SELECT * FROM admins WHERE id = ?',
      [req.session.adminId]
    );
    
    if (admins.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Admin not found' 
      });
    }
    
    const admin = admins[0];
    
    // ✅ BCRYPT + PLAIN TEXT DONO SUPPORT
    let isValidPassword = false;
    if (admin.password.startsWith('$2')) {
      isValidPassword = await bcrypt.compare(currentPassword, admin.password);
    } else {
      isValidPassword = (currentPassword === admin.password);
    }
    
    if (!isValidPassword) {
      return res.status(401).json({ 
        success: false, 
        error: 'Current password is incorrect' 
      });
    }
    
    const hashedNew = await bcrypt.hash(newPassword, 10);
    await db.query(
      'UPDATE admins SET password = ? WHERE id = ?',
      [hashedNew, req.session.adminId]
    );
    
    await logActivity(db, req.session.adminId, 'update', 'admin', req.session.adminId, 'Password changed');
    
    res.json({
      success: true,
      message: 'Password changed successfully'
    });
    
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to change password' 
    });
  }
});

module.exports = router;