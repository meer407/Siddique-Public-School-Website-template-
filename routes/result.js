// ================================================
// RESULT CHECK ROUTES - PUBLIC
// ================================================

const express = require('express');
const router = express.Router();

function normalizeCnic(cnic) {
  return cnic.replace(/-/g, '').trim();
}

// ================================================
// JOB APPLICATION RESULT BY CNIC
// ================================================
router.get('/job', async (req, res) => {
  try {
    const { cnic } = req.query;
    if (!cnic) return res.status(400).json({ success: false, error: 'CNIC is required' });

    const db = req.app.locals.db;
    const cleanCnic = normalizeCnic(cnic);

    const [results] = await db.query(
      `SELECT
        application_id, full_name, position,
        subject_department, preferred_campus,
        status, created_at
      FROM hiring
      WHERE REPLACE(cnic, '-', '') = ?
      AND status IN ('selected', 'shortlisted', 'approved', 'interview', 'screening', 'hired')
      ORDER BY created_at DESC`,
      [cleanCnic]
    );

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Result job error:', error);
    res.status(500).json({ success: false, error: 'Failed to check result' });
  }
});

// ================================================
// ADMISSION RESULT BY CNIC — WITH MARKS
// ================================================
router.get('/admission', async (req, res) => {
  try {
    const { cnic } = req.query;
    if (!cnic) return res.status(400).json({ success: false, error: 'CNIC is required' });

    const db = req.app.locals.db;
    const cleanCnic = normalizeCnic(cnic);

    // First get admission data
    const [admissions] = await db.query(
      `SELECT
        a.id, a.roll_number, a.registration_id,
        a.student_name, a.father_name,
        a.class_applied, a.campus,
        a.gender, a.status, a.created_at
      FROM admissions a
      WHERE REPLACE(a.cnic_bform, '-', '') = ?
      AND a.status IN ('approved', 'selected', 'pending', 'rejected')
      ORDER BY a.created_at DESC`,
      [cleanCnic]
    );

    if (admissions.length === 0) {
      return res.json({ success: true, data: [] });
    }

    // Try to get marks — if table doesn't exist, still return admission data
    let marksMap = {};
    try {
      const ids = admissions.map(a => a.id);
      const [marks] = await db.query(
        `SELECT admission_id,
          english_obtained, english_total,
          math_obtained, math_total,
          science_obtained, science_total,
          grand_obtained, grand_total,
          percentage, grade
         FROM entry_test_marks
         WHERE admission_id IN (?)`,
        [ids]
      );
      marks.forEach(m => { marksMap[m.admission_id] = m; });
    } catch (marksErr) {
      console.warn('Marks table not available:', marksErr.message);
    }

    // Merge marks into admission data
    const results = admissions.map(a => ({
      ...a,
      english_obtained:  marksMap[a.id]?.english_obtained  ?? null,
      english_total:     marksMap[a.id]?.english_total     ?? null,
      math_obtained:     marksMap[a.id]?.math_obtained     ?? null,
      math_total:        marksMap[a.id]?.math_total        ?? null,
      science_obtained:  marksMap[a.id]?.science_obtained  ?? null,
      science_total:     marksMap[a.id]?.science_total     ?? null,
      grand_obtained:    marksMap[a.id]?.grand_obtained    ?? null,
      grand_total:       marksMap[a.id]?.grand_total       ?? null,
      percentage:        marksMap[a.id]?.percentage        ?? null,
      grade:             marksMap[a.id]?.grade             ?? null,
    }));

    console.log('Admission result:', results[0]?.student_name, '| Marks:', results[0]?.percentage ? results[0].percentage + '%' : 'No marks');

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Result admission error:', error);
    res.status(500).json({ success: false, error: 'Failed to check result' });
  }
});

module.exports = router;