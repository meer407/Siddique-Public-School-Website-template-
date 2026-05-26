// ================================================
// ADMISSION ROUTES - COMPLETE MERGED VERSION
// Original + Roll Number System (No Duplication)
// ================================================

const express = require('express');
const router = express.Router();
const ExcelJS = require('exceljs');

// ================================================
// ACTIVITY LOG HELPER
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
    return res.status(401).json({ success: false, error: 'Not authenticated' });
  }
  if (req.session.adminRole !== 'super_admin') {
    return res.status(403).json({ success: false, error: 'Access denied. Sirf Super Admin delete kar sakta hai.' });
  }
  next();
}

// ================================================
// HELPER - Roll Number (Gender-based)
// ================================================
async function generateRollNumber(db, gender) {
  const prefix = gender === 'Male' ? 'B' : 'G';
  const [result] = await db.query(
    `SELECT MAX(CAST(SUBSTRING(roll_number, 3) AS UNSIGNED)) as max_num
     FROM admissions WHERE roll_number LIKE ?`,
    [`${prefix}-%`]
  );
  const defaultStart = prefix === 'B' ? 7080 : 0;
  const nextNumber = (result[0].max_num || defaultStart) + 1;
  return `${prefix}-${String(nextNumber).padStart(6, '0')}`;
}

// ================================================
// HELPER - Registration ID (SPS-YYYY-XXX)
// ================================================
async function generateRegistrationId(db) {
  const year = new Date().getFullYear();
  const [maxResult] = await db.query(
    `SELECT MAX(CAST(SUBSTRING(registration_id, 10) AS UNSIGNED)) as max_num
     FROM admissions WHERE registration_id LIKE ?`,
    [`SPS-${year}-%`]
  );
  const nextNumber = (maxResult[0].max_num || 0) + 1;
  return `SPS-${year}-${String(nextNumber).padStart(3, '0')}`;
}

// ================================================
// EXPORT TO EXCEL - WITH FILTERS
// ================================================
router.get('/export/excel', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { search = '', status = '', class: classFilter = '', campus = '' } = req.query;

    let query = `
      SELECT
        a.roll_number, a.registration_id,
        a.student_name, a.father_name,
        a.class_applied, a.gender, a.dob,
        a.age_years, a.age_months,
        a.cnic_bform, a.mobile, a.whatsapp,
        a.email, a.campus, a.address,
        a.previous_class, a.previous_school,
        a.status, a.created_at,
        COALESCE(m.english_obtained, '') AS english_obtained,
        COALESCE(m.english_total,    '') AS english_total,
        COALESCE(m.math_obtained,    '') AS math_obtained,
        COALESCE(m.math_total,       '') AS math_total,
        COALESCE(m.science_obtained, '') AS science_obtained,
        COALESCE(m.science_total,    '') AS science_total,
        COALESCE(m.grand_obtained,   '') AS grand_obtained,
        COALESCE(m.grand_total,      '') AS grand_total,
        COALESCE(m.percentage,       '') AS percentage,
        COALESCE(m.grade,            '') AS grade
      FROM admissions a
      LEFT JOIN entry_test_marks m ON m.admission_id = a.id
      WHERE 1=1`;

    const params = [];
    if (search) {
      query += ' AND (a.student_name LIKE ? OR a.father_name LIKE ? OR a.roll_number LIKE ? OR a.registration_id LIKE ? OR a.cnic_bform LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s, s);
    }
    if (status)      { query += ' AND a.status = ?';        params.push(status); }
    if (classFilter) { query += ' AND a.class_applied = ?'; params.push(classFilter); }
    if (campus)      { query += ' AND a.campus = ?';        params.push(campus); }
    query += ' ORDER BY a.id DESC';

    const [admissions] = await db.query(query, params);
    const workbook  = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Admissions + Marks');

    worksheet.columns = [
      { header: 'Roll Number',      key: 'roll_number',      width: 16 },
      { header: 'Registration ID',  key: 'registration_id',  width: 20 },
      { header: 'Student Name',     key: 'student_name',     width: 25 },
      { header: 'Father Name',      key: 'father_name',      width: 25 },
      { header: 'Class',            key: 'class_applied',    width: 12 },
      { header: 'Gender',           key: 'gender',           width: 10 },
      { header: 'DOB',              key: 'dob',              width: 15 },
      { header: 'Age (Years)',      key: 'age_years',        width: 10 },
      { header: 'Age (Months)',     key: 'age_months',       width: 10 },
      { header: 'CNIC/B-Form',     key: 'cnic_bform',       width: 20 },
      { header: 'Mobile',           key: 'mobile',           width: 15 },
      { header: 'WhatsApp',         key: 'whatsapp',         width: 15 },
      { header: 'Email',            key: 'email',            width: 25 },
      { header: 'Campus',           key: 'campus',           width: 20 },
      { header: 'Address',          key: 'address',          width: 30 },
      { header: 'Previous Class',   key: 'previous_class',   width: 14 },
      { header: 'Previous School',  key: 'previous_school',  width: 25 },
      { header: 'Status',           key: 'status',           width: 12 },
      { header: 'Applied On',       key: 'created_at',       width: 20 },
      { header: 'English Obtained', key: 'english_obtained', width: 16 },
      { header: 'English Total',    key: 'english_total',    width: 14 },
      { header: 'Math Obtained',    key: 'math_obtained',    width: 14 },
      { header: 'Math Total',       key: 'math_total',       width: 12 },
      { header: 'Science Obtained', key: 'science_obtained', width: 16 },
      { header: 'Science Total',    key: 'science_total',    width: 14 },
      { header: 'Total Obtained',   key: 'grand_obtained',   width: 14 },
      { header: 'Total Marks',      key: 'grand_total',      width: 12 },
      { header: 'Percentage (%)',   key: 'percentage',       width: 14 },
      { header: 'Grade',            key: 'grade',            width: 10 },
    ];

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.eachCell((cell, colNumber) => {
      cell.fill = {
        type: 'pattern', pattern: 'solid',
        fgColor: { argb: colNumber <= 19 ? 'FF006838' : 'FF6D28D9' }
      };
    });

    admissions.forEach(admission => {
      const row = worksheet.addRow(admission);
      const pctCell = row.getCell('percentage');
      if (admission.percentage !== '') {
        const pct = parseFloat(admission.percentage);
        if (pct >= 80)      pctCell.font = { bold: true, color: { argb: 'FF166534' } };
        else if (pct >= 60) pctCell.font = { bold: true, color: { argb: 'FF92400E' } };
        else if (pct > 0)   pctCell.font = { bold: true, color: { argb: 'FF991B1B' } };
      }
      const gradeCell = row.getCell('grade');
      if (admission.grade) gradeCell.font = { bold: true };
    });

    worksheet.autoFilter = { from: 'A1', to: { row: 1, column: worksheet.columns.length } };
    worksheet.views = [{ state: 'frozen', ySplit: 1 }];

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=admissions_${status || classFilter || 'all'}_${Date.now()}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('Export excel error:', error);
    res.status(500).json({ success: false, error: 'Failed to export to Excel' });
  }
});

// ================================================
// GET ALL ADMISSIONS (Paginated + Filtered)
// ================================================
router.get('/', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const { page = 1, limit = 50, search = '', status = '', class: classFilter = '', campus = '' } = req.query;
    const offset = (page - 1) * limit;

    let baseWhere = ' WHERE 1=1';
    const params      = [];
    const countParams = [];

    if (search) {
      baseWhere += ' AND (student_name LIKE ? OR father_name LIKE ? OR roll_number LIKE ? OR registration_id LIKE ? OR cnic_bform LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s, s);
      countParams.push(s, s, s, s, s);
    }
    if (status)      { baseWhere += ' AND status = ?';        params.push(status);      countParams.push(status); }
    if (classFilter) { baseWhere += ' AND class_applied = ?'; params.push(classFilter); countParams.push(classFilter); }
    if (campus)      { baseWhere += ' AND campus = ?';        params.push(campus);      countParams.push(campus); }

    const [countResult] = await db.query(`SELECT COUNT(*) as total FROM admissions${baseWhere}`, countParams);
    const total = countResult[0].total;

    params.push(parseInt(limit), parseInt(offset));
    const [admissions] = await db.query(
      `SELECT * FROM admissions${baseWhere} ORDER BY id DESC LIMIT ? OFFSET ?`,
      params
    );

    res.json({
      success: true,
      data: admissions,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / limit) }
    });

  } catch (error) {
    console.error('Get admissions error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch admissions' });
  }
});

// ================================================
// GET SINGLE ADMISSION
// ================================================
router.get('/:id', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const [admissions] = await db.query('SELECT * FROM admissions WHERE id = ?', [req.params.id]);
    if (admissions.length === 0) {
      return res.status(404).json({ success: false, error: 'Admission not found' });
    }
    res.json({ success: true, data: admissions[0] });
  } catch (error) {
    console.error('Get admission error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch admission' });
  }
});

// ================================================
// CREATE ADMISSION
// ✅ FIX: Admin manual entry + public form dono support
//    Field name mapping: classApplied OR class, cnicBform OR cnic, etc.
// ================================================
router.post('/', async (req, res) => {
  try {
    const db   = req.app.locals.db;
    const data = req.body;

    console.log('═══════════════════════════════════════');
    console.log('📥 RECEIVED DATA:');
    console.log(JSON.stringify(data, null, 2));
    console.log('═══════════════════════════════════════');

    // ✅ Field name normalization
    // Admin manual entry uses camelCase, public form uses different keys
    const studentName    = data.studentName    || data.student_name;
    const fatherName     = data.fatherName     || data.father_name;
    const dob            = data.dob;
    const classApplied   = data.classApplied   || data.class         || data.class_applied;
    const gender         = data.gender;
    const campus         = data.campus         || null;  // optional
    const cnicBform      = data.cnicBform       || data.cnic          || data.cnic_bform;
    const mobile         = data.mobile;
    const whatsapp       = data.whatsapp        || data.mobile;       // fallback to mobile
    const email          = data.email           || null;
    const landline       = data.landline        || null;
    const address        = data.address;
    const previousClass  = data.previousClass  || data.previous_class  || null;
    const previousSchool = data.previousSchool || data.previous_school || null;
    const status         = data.status         || 'pending';

    // Validate required fields
    const missing = [];
    if (!studentName)  missing.push('studentName');
    if (!fatherName)   missing.push('fatherName');
    if (!dob)          missing.push('dob');
    if (!classApplied) missing.push('classApplied');
    if (!gender)       missing.push('gender');
    if (!mobile)       missing.push('mobile');
    if (!cnicBform)    missing.push('cnicBform');
    if (!address)      missing.push('address');

    if (missing.length > 0) {
      console.error('❌ MISSING FIELDS:', missing);
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missing.join(', ')}`,
        received: Object.keys(data)
      });
    }

    // Generate IDs
    const rollNumber     = await generateRollNumber(db, gender);
    const registrationId = await generateRegistrationId(db);

    console.log(`✅ Roll Number: ${rollNumber} (${gender})`);
    console.log(`✅ Registration ID: ${registrationId}`);

    // Calculate Age
    const dobDate  = new Date(dob);
    const today    = new Date();
    let ageYears   = today.getFullYear() - dobDate.getFullYear();
    let ageMonths  = today.getMonth()    - dobDate.getMonth();
    if (ageMonths < 0) { ageYears--; ageMonths += 12; }
    const ageDecimal = ageYears + (ageMonths / 12);

    console.log(`✅ Age: ${ageYears} years, ${ageMonths} months`);

    // Insert
    const [result] = await db.query(
      `INSERT INTO admissions (
        roll_number, registration_id,
        class_applied, gender, campus, dob,
        student_name, father_name, cnic_bform,
        previous_class, previous_school,
        whatsapp, mobile, landline, email, address,
        age_years, age_months, age_decimal, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        rollNumber, registrationId,
        classApplied, gender, campus, dob,
        studentName, fatherName, cnicBform,
        previousClass, previousSchool,
        whatsapp, mobile, landline, email, address,
        ageYears, ageMonths, ageDecimal.toFixed(2),
        status
      ]
    );

    console.log('✅ DATABASE INSERT SUCCESS! ID:', result.insertId);
    console.log('═══════════════════════════════════════\n');

    await logActivity(
      db, req.session?.adminId, 'create', 'admission', result.insertId,
      `New admission: ${studentName} | Roll: ${rollNumber} | Reg: ${registrationId}`
    );

    res.status(201).json({
      success: true,
      message: 'Admission created successfully',
      id: result.insertId,
      rollNumber,
      registrationId
    });

  } catch (error) {
    console.error('═══════════════════════════════════════');
    console.error('❌ ERROR DETAILS:');
    console.error('Message:',     error.message);
    console.error('Code:',        error.code);
    console.error('SQL State:',   error.sqlState);
    console.error('SQL Message:', error.sqlMessage);
    console.error('Stack:',       error.stack);
    console.error('═══════════════════════════════════════\n');
    res.status(500).json({ success: false, error: 'Failed to create admission', details: error.message, code: error.code });
  }
});

// ================================================
// UPDATE ADMISSION
// ================================================
router.put('/:id', async (req, res) => {
  try {
    const db   = req.app.locals.db;
    const data = req.body;
    const id   = req.params.id;

    const [result] = await db.query(
      `UPDATE admissions SET
        class_applied   = COALESCE(?, class_applied),
        gender          = COALESCE(?, gender),
        campus          = COALESCE(?, campus),
        dob             = COALESCE(?, dob),
        student_name    = COALESCE(?, student_name),
        father_name     = COALESCE(?, father_name),
        cnic_bform      = COALESCE(?, cnic_bform),
        previous_class  = ?,
        previous_school = ?,
        whatsapp        = COALESCE(?, whatsapp),
        mobile          = COALESCE(?, mobile),
        landline        = ?,
        email           = ?,
        address         = COALESCE(?, address),
        status          = COALESCE(?, status),
        updated_at      = NOW()
      WHERE id = ?`,
      [
        data.class_applied,  data.gender,       data.campus,   data.dob,
        data.student_name,   data.father_name,  data.cnic_bform,
        data.previous_class  || null,
        data.previous_school || null,
        data.whatsapp,       data.mobile,
        data.landline        || null,
        data.email           || null,
        data.address,        data.status,
        id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, error: 'Admission not found' });
    }

    await logActivity(db, req.session?.adminId, 'update', 'admission', id, 'Admission updated');
    res.json({ success: true, message: 'Admission updated successfully' });

  } catch (error) {
    console.error('Update admission error:', error);
    res.status(500).json({ success: false, error: 'Failed to update admission' });
  }
});

// ================================================
// DELETE ADMISSION - SUPER ADMIN ONLY
// ================================================
router.delete('/:id', requireSuperAdmin, async (req, res) => {
  try {
    const db = req.app.locals.db;
    const id = req.params.id;

    const [admission] = await db.query(
      'SELECT roll_number, registration_id, student_name FROM admissions WHERE id = ?',
      [id]
    );

    if (admission.length === 0) {
      return res.status(404).json({ success: false, error: 'Admission not found' });
    }

    await db.query('DELETE FROM admissions WHERE id = ?', [id]);

    console.log(`🗑️ DELETED: Roll ${admission[0].roll_number} | Reg ${admission[0].registration_id} | Student: ${admission[0].student_name}`);

    await logActivity(
      db, req.session?.adminId, 'delete', 'admission', id,
      `Deleted: ${admission[0].student_name} | Roll: ${admission[0].roll_number} | Reg: ${admission[0].registration_id}`
    );

    res.json({ success: true, message: 'Admission deleted successfully' });

  } catch (error) {
    console.error('Delete admission error:', error);
    res.status(500).json({ success: false, error: 'Failed to delete admission' });
  }
});

module.exports = router;