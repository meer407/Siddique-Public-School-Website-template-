// ================================================
// ALUMNI MANAGEMENT ROUTES - COMPLETE FIX
// ================================================

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const ExcelJS = require('exceljs');

// ================================================
// ACTIVITY LOG HELPER (Non-blocking)
// ================================================
async function logActivity(db, adminId, action, module, recordId, description) {
  try {
    if (!adminId) {
      console.warn('No adminId provided for activity log');
      return;
    }
    
    await db.query(
      'INSERT INTO activity_logs (admin_id, action, module, record_id, description) VALUES (?, ?, ?, ?, ?)',
      [adminId, action, module, recordId, description]
    );
  } catch (error) {
    console.error('Activity log error:', error);
  }
}

// ================================================
// MIDDLEWARE - Super Admin Only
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
      error: 'Access denied. Sirf Super Admin delete kar sakta hai.' 
    });
  }
  next();
}

// ================================================
// 🆔 SEQUENTIAL ALUMNI ID GENERATOR
// ================================================
async function generateAlumniId(db) {
  try {
    const [result] = await db.query(
      "SELECT alumni_id FROM alumni WHERE alumni_id LIKE 'ALM-%' ORDER BY id DESC LIMIT 1"
    );
    
    let newNumber = 1;
    
    if (result.length > 0 && result[0].alumni_id) {
      const match = result[0].alumni_id.match(/ALM-(\d+)/);
      if (match) {
        newNumber = parseInt(match[1]) + 1;
      }
    }
    
    const alumniId = `ALM-${String(newNumber).padStart(3, '0')}`;
    console.log(`✅ Generated Alumni ID: ${alumniId}`);
    return alumniId;
    
  } catch (error) {
    console.error('❌ Error generating alumni ID:', error);
    return `ALM-${Date.now()}`;
  }
}

// ================================================
// PHOTO UPLOAD CONFIGURATION
// ================================================

const uploadDir = path.join(__dirname, '../public/uploads/photos');
fs.ensureDirSync(uploadDir);

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'alumni-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, JPEG, and PNG images are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter
});

// ================================================
// EXPORT TO EXCEL
// ================================================
router.get('/export/excel', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const [alumni] = await db.query(
      'SELECT * FROM alumni ORDER BY created_at DESC'
    );
    
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Alumni');
    
    worksheet.columns = [
      { header: 'Alumni ID', key: 'alumni_id', width: 20 },
      { header: 'Name', key: 'full_name', width: 25 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Phone', key: 'phone', width: 15 },
      { header: 'Graduation Year', key: 'graduation_year', width: 15 },
      { header: 'Degree', key: 'highest_degree', width: 20 },
      { header: 'Profession', key: 'profession', width: 20 },
      { header: 'Company', key: 'company', width: 25 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Featured', key: 'is_featured', width: 10 },
      { header: 'Published', key: 'is_published', width: 10 },
      { header: 'Registered', key: 'created_at', width: 20 }
    ];
    
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF006838' }
    };
    worksheet.getRow(1).font.color = { argb: 'FFFFFFFF' };
    
    alumni.forEach(alum => {
      worksheet.addRow({
        ...alum,
        is_featured: alum.is_featured ? 'Yes' : 'No',
        is_published: alum.is_published ? 'Yes' : 'No'
      });
    });
    
    worksheet.autoFilter = 'A1:L1';
    
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=alumni_${Date.now()}.xlsx`
    );
    
    await workbook.xlsx.write(res);
    res.end();
    
  } catch (error) {
    console.error('Export excel error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to export to Excel' 
    });
  }
});

// ================================================
// GET ALL ALUMNI
// ================================================
router.get('/', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { 
      page = 1, 
      limit = 50, 
      search = '', 
      status = '',
      graduation_year = '',
      featured = ''
    } = req.query;
    
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM alumni WHERE 1=1';
    const params = [];
    
    if (search) {
      query += ' AND (full_name LIKE ? OR email LIKE ? OR alumni_id LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    if (graduation_year) {
      query += ' AND graduation_year = ?';
      params.push(graduation_year);
    }
    
    if (featured !== '') {
      query += ' AND is_featured = ?';
      params.push(featured === 'true' ? 1 : 0);
    }
    
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total');
    const [countResult] = await db.query(countQuery, params);
    const total = countResult[0].total;
    
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));
    
    const [alumni] = await db.query(query, params);
    
    res.json({
      success: true,
      data: alumni,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    console.error('Get alumni error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch alumni' 
    });
  }
});

// ================================================
// APPROVE ALUMNI
// ================================================
router.post('/:id/approve', async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    await db.query(
      `UPDATE alumni SET 
        status = 'approved',
        is_published = TRUE,
        approved_by = ?,
        approved_at = NOW()
      WHERE id = ?`,
      [req.session?.adminId, req.params.id]
    );
    
    await logActivity(db, req.session?.adminId, 'approve', 'alumni', req.params.id, 'Alumni approved');
    
    res.json({
      success: true,
      message: 'Alumni approved and published successfully'
    });
    
  } catch (error) {
    console.error('Approve alumni error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to approve alumni' 
    });
  }
});

// ================================================
// REJECT ALUMNI
// ================================================
router.post('/:id/reject', async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    await db.query(
      `UPDATE alumni SET 
        status = 'rejected',
        is_published = FALSE
      WHERE id = ?`,
      [req.params.id]
    );
    
    await logActivity(db, req.session?.adminId, 'reject', 'alumni', req.params.id, 'Alumni rejected');
    
    res.json({
      success: true,
      message: 'Alumni registration rejected'
    });
    
  } catch (error) {
    console.error('Reject alumni error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to reject alumni' 
    });
  }
});

// ================================================
// TOGGLE FEATURED STATUS ✅ FIXED
// ================================================
router.post('/:id/toggle-featured', async (req, res) => {
  try {
    const db = req.app.locals.db;

    const [before] = await db.query('SELECT is_featured FROM alumni WHERE id = ?', [req.params.id]);
    if (!before.length) return res.status(404).json({ success: false, error: 'Not found' });

    await db.query(
      'UPDATE alumni SET is_featured = NOT is_featured WHERE id = ?',
      [req.params.id]
    );
    
    await logActivity(db, req.session?.adminId, 'update', 'alumni', req.params.id, 'Featured status toggled');

    const newStatus = !before[0].is_featured;
    res.json({ 
      success: true, 
      is_featured: newStatus, 
      message: newStatus ? '⭐ Added to featured!' : 'Removed from featured' 
    });

  } catch (error) {
    console.error('Toggle featured error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to toggle featured status' 
    });
  }
});

// ================================================
// GET SINGLE ALUMNI
// ================================================
router.get('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const [alumni] = await db.query(
      'SELECT * FROM alumni WHERE id = ?',
      [req.params.id]
    );
    
    if (alumni.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Alumni not found' 
      });
    }
    
    res.json({
      success: true,
      data: alumni[0]
    });
    
  } catch (error) {
    console.error('Get alumni error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch alumni' 
    });
  }
});

// ================================================
// CREATE ALUMNI REGISTRATION
// ================================================
router.post('/', upload.single('photo'), async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    let data = {};
    if (req.body.data) {
      data = JSON.parse(req.body.data);
    } else {
      data = req.body;
    }
    
    console.log('📥 Received data:', data);
    
    let photoPath = null;
    let photoFilename = null;
    
    if (req.file) {
      photoPath = `/uploads/photos/${req.file.filename}`;
      photoFilename = req.file.filename;
    }

    let alumniIdToSave;
    const userProvidedId = data.alumniId || data.alumni_id;
    
    if (userProvidedId && userProvidedId.startsWith('SPS-')) {
      alumniIdToSave = userProvidedId;
      console.log('✅ Using user-provided SPS ID:', alumniIdToSave);
    } else {
      alumniIdToSave = await generateAlumniId(db);
      console.log('✅ Generated sequential ID:', alumniIdToSave);
    }
    
    console.log('📧 Email:', data.email);
    console.log('📱 Phone:', data.phone);
    console.log('🆔 Alumni ID:', alumniIdToSave);

    // ✅ Email duplicate check
    const [existing] = await db.query(
      'SELECT id FROM alumni WHERE email = ?',
      [data.email]
    );
    if (existing.length > 0) {
      if (req.file) fs.remove(req.file.path).catch(() => {});
      return res.status(400).json({
        success: false,
        error: 'Ye email already registered hai. Doosra email use karein.'
      });
    }

    // ✅ Alumni ID duplicate check
    const [existingId] = await db.query(
      'SELECT id FROM alumni WHERE alumni_id = ?',
      [alumniIdToSave]
    );
    if (existingId.length > 0) {
      if (req.file) fs.remove(req.file.path).catch(() => {});
      return res.status(400).json({
        success: false,
        error: 'Ye SPS Admission ID already registered hai. Admin se rabta karein.'
      });
    }
    
    const [result] = await db.query(
      `INSERT INTO alumni (
        alumni_id, full_name, father_name, dob, cnic, email, phone, address,
        photo_filename, photo_path,
        admission_year, class_joined, graduation_year, last_class_passed, campus,
        highest_degree, field_of_study, university,
        current_status, profession, job_title, company, years_experience, industry,
        bio, achievements,
        facebook_url, linkedin_url, twitter_url, instagram_url,
        motivation, contribution,
        status, is_featured, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        alumniIdToSave,
        data.fullName   || data.full_name,
        data.fatherName || data.father_name,
        data.dob,
        data.cnic,
        data.email,
        data.phone,
        data.address,
        photoFilename,
        photoPath,
        data.admissionYear  || data.admission_year,
        data.classJoined    || data.class_joined,
        data.graduationYear || data.graduation_year,
        data.lastClass      || data.last_class_passed,
        data.campus,
        data.degree         || data.highest_degree,
        data.field          || data.field_of_study,
        data.university,
        data.status         || data.current_status,
        data.profession,
        data.jobTitle       || data.job_title,
        data.company,
        data.experience     || data.years_experience,
        data.industry,
        data.bio,
        data.achievements,
        data.facebook       || data.facebook_url,
        data.linkedin       || data.linkedin_url,
        data.twitter        || data.twitter_url,
        data.instagram      || data.instagram_url,
        data.motivation,
        data.contribution,
        'pending', false, false
      ]
    );
    
    console.log('✅ Alumni saved! Database ID:', result.insertId);
    
    res.status(201).json({
      success: true,
      message: 'Alumni registration submitted. Awaiting admin approval.',
      id: result.insertId,
      alumniId: alumniIdToSave
    });
    
  } catch (error) {
    console.error('❌ Create alumni error:', error);
    
    if (req.file) {
      fs.remove(req.file.path).catch(err => console.error('Photo cleanup error:', err));
    }
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to submit registration' 
    });
  }
});

// ================================================
// UPDATE ALUMNI
// ================================================
router.put('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const data = req.body;
    
    await db.query(
      `UPDATE alumni SET
        full_name = COALESCE(?, full_name),
        email = COALESCE(?, email),
        phone = COALESCE(?, phone),
        current_status = COALESCE(?, current_status),
        profession = COALESCE(?, profession),
        job_title = COALESCE(?, job_title),
        company = COALESCE(?, company),
        bio = COALESCE(?, bio),
        status = COALESCE(?, status)
      WHERE id = ?`,
      [
        data.full_name, data.email, data.phone,
        data.current_status, data.profession, data.job_title, 
        data.company, data.bio, data.status,
        req.params.id
      ]
    );
    
    await logActivity(db, req.session?.adminId, 'update', 'alumni', req.params.id, 'Alumni updated');
    
    res.json({
      success: true,
      message: 'Alumni updated successfully'
    });
    
  } catch (error) {
    console.error('Update alumni error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to update alumni' 
    });
  }
});

// ================================================
// DELETE ALUMNI - ✅ SUPER ADMIN ONLY
// ================================================
router.delete('/:id', requireSuperAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    const [alumni] = await db.query('SELECT photo_path FROM alumni WHERE id = ?', [req.params.id]);
    
    if (alumni.length > 0 && alumni[0].photo_path) {
      const photoPath = path.join(__dirname, '../public', alumni[0].photo_path);
      await fs.remove(photoPath).catch(err => console.error('Photo delete error:', err));
    }
    
    await db.query('DELETE FROM alumni WHERE id = ?', [req.params.id]);
    
    await logActivity(db, req.session?.adminId, 'delete', 'alumni', req.params.id, 'Alumni deleted');
    
    res.json({
      success: true,
      message: 'Alumni deleted successfully'
    });
    
  } catch (error) {
    console.error('Delete alumni error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete alumni' 
    });
  }
});

module.exports = router;