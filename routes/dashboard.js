// ================================================
// DASHBOARD ROUTES (Statistics & Overview)
// ================================================

const express = require('express');
const router = express.Router();

// ================================================
// GET DASHBOARD STATISTICS
// ================================================
router.get('/stats', async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    // Admission Stats
    const [admissionStats] = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected
      FROM admissions
    `);
    
    // Hiring Stats
    const [hiringStats] = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_apps,
        SUM(CASE WHEN status = 'shortlisted' THEN 1 ELSE 0 END) as shortlisted,
        SUM(CASE WHEN status = 'hired' THEN 1 ELSE 0 END) as hired
      FROM hiring
    `);
    
    // Alumni Stats
    const [alumniStats] = await db.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_approval,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
        SUM(CASE WHEN is_featured = 1 THEN 1 ELSE 0 END) as featured
      FROM alumni
    `);
    
    // Recent Activity
    const [recentActivity] = await db.query(`
      SELECT 
        l.action,
        l.module,
        l.description,
        l.created_at,
        COALESCE(a.username, 'System') as username,
        COALESCE(a.full_name, 'System') as full_name
      FROM activity_logs l
      LEFT JOIN admins a ON l.admin_id = a.id
      ORDER BY l.created_at DESC
      LIMIT 10
    `);
    
    // Admission Trends (Last 30 days)
    const [admissionTrends] = await db.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM admissions
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `);
    
    // Hiring Trends (Last 30 days)
    const [hiringTrends] = await db.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as count
      FROM hiring
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `);
    
    res.json({
      success: true,
      data: {
        admission: admissionStats[0],
        hiring: hiringStats[0],
        alumni: alumniStats[0],
        recentActivity,
        trends: {
          admission: admissionTrends,
          hiring: hiringTrends
        }
      }
    });
    
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch dashboard statistics' 
    });
  }
});

// ================================================
// GET RECENT ACTIVITY (For Dashboard Widget)
// ================================================
router.get('/activity', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const limit = req.query.limit || 10;
    
    const [activities] = await db.query(
      `SELECT 
        l.id,
        l.action,
        l.module,
        l.description,
        l.created_at,
        COALESCE(a.username, 'System') as admin_name,
        COALESCE(a.full_name, 'System') as admin_full_name
       FROM activity_logs l
       LEFT JOIN admins a ON l.admin_id = a.id
       ORDER BY l.created_at DESC
       LIMIT ?`,
      [parseInt(limit)]
    );
    
    res.json({
      success: true,
      data: activities
    });
    
  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch activity logs',
      data: [] // Return empty array instead of failing
    });
  }
});

// ================================================
// GET CLASS-WISE ADMISSION STATS
// ================================================
router.get('/admission-by-class', async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    const [stats] = await db.query(`
      SELECT 
        class_applied,
        COUNT(*) as total,
        SUM(CASE WHEN gender = 'Male' THEN 1 ELSE 0 END) as male_count,
        SUM(CASE WHEN gender = 'Female' THEN 1 ELSE 0 END) as female_count
      FROM admissions
      GROUP BY class_applied
      ORDER BY class_applied
    `);
    
    res.json({
      success: true,
      data: stats
    });
    
  } catch (error) {
    console.error('Get class stats error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch class statistics' 
    });
  }
});

// ================================================
// GET POSITION-WISE HIRING STATS
// ================================================
router.get('/hiring-by-position', async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    const [stats] = await db.query(`
      SELECT 
        position,
        COUNT(*) as total,
        SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new_apps,
        SUM(CASE WHEN status = 'shortlisted' THEN 1 ELSE 0 END) as shortlisted
      FROM hiring
      GROUP BY position
      ORDER BY total DESC
    `);
    
    res.json({
      success: true,
      data: stats
    });
    
  } catch (error) {
    console.error('Get position stats error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch position statistics' 
    });
  }
});

// ================================================
// GET YEAR-WISE ALUMNI STATS
// ================================================
router.get('/alumni-by-year', async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    const [stats] = await db.query(`
      SELECT 
        graduation_year,
        COUNT(*) as total,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved
      FROM alumni
      GROUP BY graduation_year
      ORDER BY graduation_year DESC
    `);
    
    res.json({
      success: true,
      data: stats
    });
    
  } catch (error) {
    console.error('Get year stats error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch year statistics' 
    });
  }
});

module.exports = router;