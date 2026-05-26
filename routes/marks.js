// =============================================
// MARKS ROUTES — routes/marks.js
// =============================================
const express = require('express');
const router  = express.Router();

// ── Grade calculator ──────────────────────────
function calculateGrade(percentage) {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B+';
  if (percentage >= 60) return 'B';
  if (percentage >= 50) return 'C';
  if (percentage >= 40) return 'D';
  return 'F';
}

// ── Auth middleware ───────────────────────────
function requireAuth(req, res, next) {
  if (!req.session || !req.session.adminId) {
    return res.status(401).json({ success: false, error: 'Not authenticated' });
  }
  next();
}

// =============================================
// AUTO CREATE TABLE if not exists
// =============================================
async function ensureTable(db) {
  await db.query(`
    CREATE TABLE IF NOT EXISTS entry_test_marks (
      id                INT AUTO_INCREMENT PRIMARY KEY,
      admission_id      INT NOT NULL UNIQUE,
      english_obtained  DECIMAL(5,2) DEFAULT 0,
      english_total     DECIMAL(5,2) DEFAULT 100,
      math_obtained     DECIMAL(5,2) DEFAULT 0,
      math_total        DECIMAL(5,2) DEFAULT 100,
      science_obtained  DECIMAL(5,2) DEFAULT 0,
      science_total     DECIMAL(5,2) DEFAULT 100,
      grand_obtained    DECIMAL(6,2) DEFAULT 0,
      grand_total       DECIMAL(6,2) DEFAULT 300,
      percentage        DECIMAL(5,2) DEFAULT 0,
      grade             VARCHAR(5)   DEFAULT NULL,
      entered_by        INT          DEFAULT NULL,
      created_at        DATETIME     DEFAULT CURRENT_TIMESTAMP,
      updated_at        DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (admission_id) REFERENCES admissions(id) ON DELETE CASCADE
    )
  `);
}

// =============================================
// POST — Save/Update marks
// POST /api/marks
// =============================================
router.post('/', requireAuth, async (req, res) => {
  try {
    const db   = req.app.locals.db;
    await ensureTable(db);

    const data = req.body;
    console.log('📥 Marks received:', data);

    const admissionId     = parseInt(data.admissionId);
    const englishObtained = parseFloat(data.englishObtained) || 0;
    const englishTotal    = parseFloat(data.englishTotal)    || 100;
    const mathObtained    = parseFloat(data.mathObtained)    || 0;
    const mathTotal       = parseFloat(data.mathTotal)       || 100;
    const scienceObtained = parseFloat(data.scienceObtained) || 0;
    const scienceTotal    = parseFloat(data.scienceTotal)    || 100;

    if (!admissionId || isNaN(admissionId)) {
      return res.status(400).json({ success: false, error: 'Invalid admission ID' });
    }

    // Validate
    if (englishObtained > englishTotal || mathObtained > mathTotal || scienceObtained > scienceTotal) {
      return res.status(400).json({ success: false, error: 'Obtained marks cannot exceed total marks' });
    }

    const grandObtained = englishObtained + mathObtained + scienceObtained;
    const grandTotal    = englishTotal + mathTotal + scienceTotal;
    const percentage    = grandTotal > 0 ? (grandObtained / grandTotal) * 100 : 0;
    const grade         = calculateGrade(percentage);

    await db.query(
      `INSERT INTO entry_test_marks
        (admission_id, english_obtained, english_total,
         math_obtained, math_total, science_obtained, science_total,
         grand_obtained, grand_total, percentage, grade, entered_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        english_obtained = VALUES(english_obtained),
        english_total    = VALUES(english_total),
        math_obtained    = VALUES(math_obtained),
        math_total       = VALUES(math_total),
        science_obtained = VALUES(science_obtained),
        science_total    = VALUES(science_total),
        grand_obtained   = VALUES(grand_obtained),
        grand_total      = VALUES(grand_total),
        percentage       = VALUES(percentage),
        grade            = VALUES(grade),
        entered_by       = VALUES(entered_by),
        updated_at       = NOW()`,
      [
        admissionId,
        englishObtained, englishTotal,
        mathObtained,    mathTotal,
        scienceObtained, scienceTotal,
        grandObtained.toFixed(2),
        grandTotal.toFixed(2),
        percentage.toFixed(2),
        grade,
        req.session.adminId
      ]
    );

    console.log(`✅ Marks saved: Admission ${admissionId} | ${grandObtained}/${grandTotal} = ${percentage.toFixed(1)}% (${grade})`);

    res.json({
      success: true,
      message: 'Marks saved successfully',
      calculated: {
        grandObtained: grandObtained.toFixed(2),
        grandTotal:    grandTotal.toFixed(2),
        percentage:    percentage.toFixed(2),
        grade
      }
    });

  } catch (error) {
    console.error('❌ Save marks error:', error.message);
    console.error('   SQL:', error.sqlMessage);
    res.status(500).json({ success: false, error: error.sqlMessage || error.message });
  }
});

// =============================================
// GET all marks
// GET /api/marks
// =============================================
router.get('/', requireAuth, async (req, res) => {
  try {
    const db = req.app.locals.db;
    await ensureTable(db);
    const { class: classFilter = '', campus = '' } = req.query;

    let query = `
      SELECT m.*, a.student_name, a.father_name, a.class_applied,
             a.campus, a.gender, a.cnic_bform, a.roll_number
      FROM entry_test_marks m
      JOIN admissions a ON a.id = m.admission_id
      WHERE 1=1
    `;
    const params = [];
    if (classFilter) { query += ' AND a.class_applied = ?'; params.push(classFilter); }
    if (campus)      { query += ' AND a.campus = ?';        params.push(campus); }
    query += ' ORDER BY m.percentage DESC';

    const [rows] = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Get all marks error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// =============================================
// GET marks for one admission
// GET /api/marks/:admissionId
// =============================================
router.get('/:admissionId', requireAuth, async (req, res) => {
  try {
    const db = req.app.locals.db;
    await ensureTable(db);
    const [rows] = await db.query(
      'SELECT * FROM entry_test_marks WHERE admission_id = ?',
      [req.params.admissionId]
    );
    res.json({ success: true, data: rows[0] || null });
  } catch (error) {
    console.error('Get marks error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// =============================================
// DELETE marks
// DELETE /api/marks/:admissionId
// =============================================
router.delete('/:admissionId', requireAuth, async (req, res) => {
  try {
    const db = req.app.locals.db;
    await db.query('DELETE FROM entry_test_marks WHERE admission_id = ?', [req.params.admissionId]);
    res.json({ success: true, message: 'Marks deleted' });
  } catch (error) {
    console.error('Delete marks error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;