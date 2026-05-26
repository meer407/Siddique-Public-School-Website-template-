// ================================================
// HIRING MANAGEMENT ROUTES - WITH SEQUENTIAL IDs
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
// 🆔 SEQUENTIAL JOB APPLICATION ID GENERATOR
// ================================================
async function generateJobApplicationId(db) {
  try {
    // Count total records — simple sequential, never reused
    const [countResult] = await db.query(
      'SELECT COUNT(*) as total FROM hiring'
    );
    const total = countResult[0].total;

    // Try to find max sequential ID (ignore old timestamp-based IDs)
    const [seqResult] = await db.query(
      `SELECT application_id FROM hiring
       WHERE application_id REGEXP '^JOB-[0-9]{3,6}$'
       ORDER BY CAST(SUBSTRING(application_id, 5) AS UNSIGNED) DESC
       LIMIT 1`
    );

    let newNumber = total + 1;

    if (seqResult.length > 0) {
      const match = seqResult[0].application_id.match(/JOB-(\d+)/);
      if (match) {
        const maxSeq = parseInt(match[1]);
        newNumber = Math.max(newNumber, maxSeq + 1);
      }
    }

    const applicationId = `JOB-${String(newNumber).padStart(3, '0')}`;
    console.log(`✅ Generated Job Application ID: ${applicationId}`);
    return applicationId;

  } catch (error) {
    console.error('❌ Error generating application ID:', error);
    // Safe fallback: count-based
    const [c] = await db.query('SELECT COUNT(*) as total FROM hiring').catch(() => [[{total:0}]]);
    return `JOB-${String((c[0]?.total||0)+1).padStart(3,'0')}`;
  }
}

// ================================================
// FILE UPLOAD CONFIGURATION
// ================================================

// ✅ FIX: Database mein 'uploads/careers/cvs' store hai - same folder use karo
const uploadDir = path.join(__dirname, '../public/uploads/cvs');
fs.ensureDirSync(uploadDir);

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const sanitizedName = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    cb(null, uniqueSuffix + '-' + sanitizedName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['application/pdf', 'application/msword', 
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, DOC, and DOCX files are allowed'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter
});

// ================================================
// EXPORT TO EXCEL - WITH FILTERS ✅
// ================================================
router.get('/export/excel', async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    const { search = '', position = '', status = '' } = req.query;
    
    let query = 'SELECT * FROM hiring WHERE 1=1';
    const params = [];
    
    if (search) {
      query += ' AND (full_name LIKE ? OR email LIKE ? OR application_id LIKE ? OR mobile LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam, searchParam);
    }
    
    if (position) {
      query += ' AND position = ?';
      params.push(position);
    }
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY created_at DESC';
    
    const [applications] = await db.query(query, params);
    
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Job Applications');
    
    worksheet.columns = [
      { header: 'App ID', key: 'application_id', width: 20 },
      { header: 'Name', key: 'full_name', width: 25 },
      { header: 'Father Name', key: 'father_name', width: 25 },
      { header: 'Position', key: 'position', width: 20 },
      { header: 'Subject', key: 'subject_department', width: 20 },
      { header: 'Qualification', key: 'highest_qualification', width: 20 },
      { header: 'Experience', key: 'experience', width: 15 },
      { header: 'Mobile', key: 'mobile', width: 15 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'CNIC', key: 'cnic', width: 18 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Applied On', key: 'created_at', width: 20 }
    ];
    
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF006838' }
    };
    worksheet.getRow(1).font.color = { argb: 'FFFFFFFF' };
    
    applications.forEach(app => {
      worksheet.addRow(app);
    });
    
    worksheet.autoFilter = 'A1:L1';
    
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=job_applications_${Date.now()}.xlsx`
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
// GET ALL APPLICATIONS
// ================================================
router.get('/', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { 
      page = 1, 
      limit = 50, 
      search = '', 
      position = '', 
      status = ''
    } = req.query;
    
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM hiring WHERE 1=1';
    const params = [];
    
    if (search) {
      query += ' AND (full_name LIKE ? OR email LIKE ? OR application_id LIKE ? OR mobile LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam, searchParam);
    }
    
    if (position) {
      query += ' AND position = ?';
      params.push(position);
    }
    
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total');
    const [countResult] = await db.query(countQuery, params);
    const total = countResult[0].total;
    
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));
    
    const [applications] = await db.query(query, params);
    
    res.json({
      success: true,
      data: applications,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    });
    
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch applications' 
    });
  }
});

// ================================================
// ✅ FIXED: CV DOWNLOAD
// Database mein cv_path: uploads\careers\cvs\filename.docx (Windows backslash)
// Fix: backslash ko forward slash mein convert karo, phir public folder se join karo
// ================================================
router.get('/:id/cv', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const [apps] = await db.query(
      'SELECT cv_filename, cv_path FROM hiring WHERE id = ?',
      [req.params.id]
    );
    
    if (apps.length === 0 || !apps[0].cv_path) {
      return res.status(404).json({ 
        success: false, 
        error: 'CV not found' 
      });
    }

    // ✅ FIX: careers.js uploads/careers/cvs/ mein save karta hai (project root se)
    // cv_path absolute ya relative ho sakta hai - filename se dhundho
    const cvFilename = apps[0].cv_filename;
    const cvPath = path.join(__dirname, '../uploads/careers/cvs', cvFilename);
    console.log('📁 DB cv_path:', apps[0].cv_path);
    console.log('📁 Resolved path:', cvPath);
    
    if (!fs.existsSync(cvPath)) {
      console.error('❌ File not found at:', cvPath);
      return res.status(404).json({ 
        success: false, 
        error: 'CV file not found on server' 
      });
    }
    
    res.download(cvPath, cvFilename);
    
  } catch (error) {
    console.error('Download CV error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to download CV' 
    });
  }
});

// ================================================
// GET SINGLE APPLICATION
// ================================================
router.get('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const [applications] = await db.query(
      'SELECT * FROM hiring WHERE id = ?',
      [req.params.id]
    );
    
    if (applications.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Application not found' 
      });
    }
    
    res.json({
      success: true,
      data: applications[0]
    });
    
  } catch (error) {
    console.error('Get application error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch application' 
    });
  }
});

// ================================================
// CREATE APPLICATION - WITH SEQUENTIAL ID ✅
// ================================================
router.post('/', upload.single('cv'), async (req, res) => {
  try {
    const db = req.app.locals.db;
    const data = JSON.parse(req.body.data || '{}');
    
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        error: 'CV file is required' 
      });
    }
    
    const cvPath = `uploads/cvs/${req.file.filename}`;
    
    const applicationId = await generateJobApplicationId(db);
    console.log('✅ Using Application ID:', applicationId);
    
    const [result] = await db.query(
      `INSERT INTO hiring (
        application_id, position, subject_department, preferred_campus,
        full_name, father_name, cnic, dob, gender, marital_status, address,
        mobile, whatsapp, email,
        highest_qualification, major_specialization, institution, 
        year_completion, cgpa_percentage,
        experience, previous_institution, designation, responsibilities,
        cv_filename, cv_path, cover_letter,
        source, salary_expectation, available_from, comments, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        applicationId,
        data.position, data.subject, data.campuses,
        data.fullName, data.fatherName, data.cnic, data.dob, 
        data.gender, data.maritalStatus, data.address,
        data.mobile, data.whatsapp, data.email,
        data.qualification, data.major, data.institution,
        data.yearCompletion, data.cgpa,
        data.experience, data.previousInstitution, 
        data.designation, data.responsibilities,
        req.file.filename, cvPath, data.coverLetter,
        data.source, data.salary, data.availableFrom, 
        data.comments, 'pending'
      ]
    );
    
    await logActivity(
      db, 
      req.session?.adminId, 
      'create', 
      'hiring', 
      result.insertId, 
      `New application: ${data.fullName}`
    );
    
    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      id: result.insertId,
      applicationId: applicationId
    });
    
  } catch (error) {
    console.error('Create application error:', error);
    
    if (req.file) {
      fs.remove(req.file.path).catch(err => console.error('File cleanup error:', err));
    }
    
    res.status(500).json({ 
      success: false, 
      error: 'Failed to submit application' 
    });
  }
});

// ================================================
// UPDATE APPLICATION - STATUS ONLY or FULL EDIT
// ================================================
router.put('/:id', async (req, res) => {
  try {
    const db   = req.app.locals.db;
    const data = req.body;
    const id   = req.params.id;

    // If only status is being updated (from status modal)
    if (data.statusOnly === true || data.statusOnly === 'true') {
      if (!data.status) {
        return res.status(400).json({ success: false, error: 'Status is required' });
      }
      await db.query(
        'UPDATE hiring SET status = ? WHERE id = ?',
        [data.status, id]
      );
      console.log('✅ Status updated: ID', id, '→', data.status);
      await logActivity(db, req.session?.adminId, 'update', 'hiring', id, `Status changed to: ${data.status}`);
      return res.json({ success: true, message: 'Status updated successfully' });
    }

    // Full form edit
    const fields = [];
    const values = [];

    const allowed = {
      position:          data.position,
      subject_department: data.subject_department,
      preferred_campus:  data.preferred_campus,
      full_name:         data.full_name,
      father_name:       data.father_name,
      cnic:              data.cnic,
      dob:               data.dob,
      gender:            data.gender,
      marital_status:    data.marital_status,
      address:           data.address,
      mobile:            data.mobile,
      whatsapp:          data.whatsapp,
      email:             data.email,
      highest_qualification: data.highest_qualification,
      major_specialization:  data.major_specialization,
      institution:           data.institution,
      year_completion:       data.year_completion,
      cgpa_percentage:       data.cgpa_percentage,
      experience:            data.experience,
      previous_institution:  data.previous_institution,
      designation:           data.designation,
      responsibilities:      data.responsibilities,
      salary_expectation:    data.salary_expectation,
      available_from:        data.available_from,
      comments:              data.comments,
      status:                data.status,
    };

    Object.entries(allowed).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        fields.push(`${key} = ?`);
        values.push(val);
      }
    });

    if (fields.length === 0) {
      return res.status(400).json({ success: false, error: 'No fields to update' });
    }

    fields.push('updated_at = NOW()');
    values.push(id);

    await db.query(`UPDATE hiring SET ${fields.join(', ')} WHERE id = ?`, values);

    await logActivity(db, req.session?.adminId, 'update', 'hiring', id, `Application fully edited`);

    res.json({ success: true, message: 'Application updated successfully' });

  } catch (error) {
    console.error('Update application error:', error);
    res.status(500).json({ success: false, error: 'Failed to update application' });
  }
});

// ================================================
// DELETE APPLICATION - ✅ SUPER ADMIN ONLY
// ================================================
router.delete('/:id', requireSuperAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    
    const [apps] = await db.query('SELECT cv_path FROM hiring WHERE id = ?', [req.params.id]);
    
    if (apps.length > 0 && apps[0].cv_path) {
      const cvPath = path.join(__dirname, '../uploads/careers/cvs', path.basename(apps[0].cv_path.replace(/\\/g, '/')));
      await fs.remove(cvPath).catch(err => console.error('CV delete error:', err));
    }
    
    await db.query('DELETE FROM hiring WHERE id = ?', [req.params.id]);
    
    await logActivity(
      db, 
      req.session?.adminId, 
      'delete', 
      'hiring', 
      req.params.id, 
      'Application deleted'
    );
    
    res.json({
      success: true,
      message: 'Application deleted successfully'
    });
    
  } catch (error) {
    console.error('Delete application error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to delete application' 
    });
  }
});

module.exports = router;