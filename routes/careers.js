// ================================================
// CAREERS / PUBLIC JOB APPLICATION ROUTES
// ================================================
// File: routes/careers.js
// 
// Endpoints:
//   POST /api/careers/submit  — public form submission
//   GET  /api/careers/status/:id — check application status
// ================================================

const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const path     = require('path');
const fs       = require('fs');

// ── Safe nodemailer import ──────────────────────
let nodemailer = null;
let transporter = null;

try {
  nodemailer = require('nodemailer');
  if (typeof nodemailer.createTransport === 'function') {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
    console.log('✅ Email transporter ready:', process.env.EMAIL_USER);
  } else {
    console.warn('⚠️  nodemailer.createTransport not a function — email disabled');
  }
} catch (e) {
  console.warn('⚠️  nodemailer not found — email disabled');
}

// ── Helper: send mail safely ────────────────────
async function sendMail(options) {
  if (!transporter) return false;
  try {
    await transporter.sendMail(options);
    return true;
  } catch (err) {
    console.error('⚠️  Email send error:', err.message);
    return false;
  }
}

// ================================================
// MULTER — CV upload configuration
// ================================================
const uploadDir = 'uploads/careers/cvs';

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const unique   = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const safe     = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    cb(null, `CV-${unique}-${safe}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = /pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document/;
  const extOk   = /\.(pdf|doc|docx)$/i.test(file.originalname);
  const mimeOk  = allowed.test(file.mimetype);
  if (extOk || mimeOk) cb(null, true);
  else cb(new Error('Only PDF, DOC, DOCX files allowed'));
};

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter,
});

// ================================================
// EMAIL TEMPLATES
// ================================================
function applicantEmailHTML(data) {
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>
  body{font-family:Arial,sans-serif;color:#333;max-width:600px;margin:0 auto;padding:20px}
  .header{background:linear-gradient(135deg,#006838,#00843d);color:white;padding:30px;text-align:center;border-radius:10px 10px 0 0}
  .content{background:#f8f6f3;padding:30px;border-radius:0 0 10px 10px}
  .box{background:white;padding:20px;margin:20px 0;border-left:4px solid #006838;border-radius:5px}
  .row{padding:8px 0;border-bottom:1px solid #eee}
  .lbl{font-weight:bold;color:#006838;display:inline-block;width:150px}
  .footer{text-align:center;margin-top:20px;color:#888;font-size:13px;border-top:2px solid #006838;padding-top:15px}
  .note{background:#fff3cd;padding:12px;border-radius:5px;margin:15px 0;font-size:14px}
</style></head><body>
<div class="header">
  <div style="font-size:26px;font-weight:bold;">SIDDEEQ PUBLIC SCHOOL</div>
  <p style="margin:5px 0 0">Excellence in Education</p>
</div>
<div class="content">
  <h2 style="color:#006838">Application Received ✅</h2>
  <p>Dear <strong>${data.fullName}</strong>,</p>
  <p>Thank you for applying for <strong>${data.position}</strong>. Your application has been received successfully.</p>

  <div class="box">
    <h3 style="color:#006838;margin-top:0">Application Summary</h3>
    <div class="row"><span class="lbl">Application ID:</span><strong style="color:#006838;font-size:18px">${data.applicationId}</strong></div>
    <div class="row"><span class="lbl">Position:</span>${data.position}</div>
    <div class="row"><span class="lbl">Subject/Dept:</span>${data.subject}</div>
    <div class="row"><span class="lbl">Campus:</span>${data.campuses}</div>
    <div class="row"><span class="lbl">Email:</span>${data.email}</div>
    <div class="row" style="border:none"><span class="lbl">Applied On:</span>${new Date().toLocaleDateString('en-GB')}</div>
  </div>

  <h3 style="color:#006838">What Happens Next?</h3>
  <ul style="padding-left:20px;line-height:2">
    <li>HR team will review your application within <strong>7–10 business days</strong></li>
    <li>If shortlisted, you will be contacted via email/phone for interview</li>
    <li>Interview results communicated within <strong>3–5 days</strong> after interview</li>
  </ul>

  <div class="note">
    📌 <strong>Note:</strong> If you do not hear from us within 15 days, please consider your application unsuccessful. Thank you for your interest.
  </div>

  <p>Best regards,<br><strong>HR Department</strong><br>
  Siddeeq Public School<br>
  📞 +92 51 4841494-98<br>
  📧 hr@siddeeqeen.edu.pk</p>
</div>
<div class="footer">
  <p>© 2026 Siddeeq Public School · This is an automated email, do not reply.</p>
</div>
</body></html>`;
}

function hrEmailHTML(data, cvFilename) {
  const field = (lbl, val) => val
    ? `<tr><td style="padding:8px 12px;font-weight:bold;color:#006838;width:180px;border-bottom:1px solid #eee">${lbl}</td><td style="padding:8px 12px;border-bottom:1px solid #eee">${val}</td></tr>`
    : '';
  return `<!DOCTYPE html>
<html><head><meta charset="UTF-8">
<style>body{font-family:Arial,sans-serif;color:#333;max-width:700px;margin:0 auto;padding:20px}</style>
</head><body>
<div style="background:linear-gradient(135deg,#006838,#00843d);color:white;padding:20px;text-align:center;border-radius:10px 10px 0 0">
  <h2 style="margin:0">🆕 NEW JOB APPLICATION RECEIVED</h2>
  <p style="margin:5px 0 0">Siddeeq Public School — HR Portal</p>
</div>
<div style="background:#f8f6f3;padding:30px;border-radius:0 0 10px 10px">

  <div style="background:#ffd700;padding:12px;border-radius:8px;margin-bottom:20px;text-align:center;font-weight:bold">
    ⚠️ NEW APPLICATION — REQUIRES REVIEW
  </div>

  <table width="100%" style="background:white;border-radius:8px;border-collapse:collapse;margin-bottom:16px">
    <tr><th colspan="2" style="background:#e8f5e9;padding:12px;text-align:left;color:#006838;border-radius:8px 8px 0 0">📋 Position Details</th></tr>
    ${field('Application ID', data.applicationId)}
    ${field('Position', data.position)}
    ${field('Subject/Dept', data.subject)}
    ${field('Campus', data.campuses)}
  </table>

  <table width="100%" style="background:white;border-radius:8px;border-collapse:collapse;margin-bottom:16px">
    <tr><th colspan="2" style="background:#e8f5e9;padding:12px;text-align:left;color:#006838;border-radius:8px 8px 0 0">👤 Personal Information</th></tr>
    ${field('Full Name', data.fullName)}
    ${field("Father's Name", data.fatherName)}
    ${field('CNIC', data.cnic)}
    ${field('Date of Birth', data.dob)}
    ${field('Gender', data.gender)}
    ${field('Marital Status', data.maritalStatus)}
    ${field('Address', data.address)}
  </table>

  <table width="100%" style="background:white;border-radius:8px;border-collapse:collapse;margin-bottom:16px">
    <tr><th colspan="2" style="background:#e8f5e9;padding:12px;text-align:left;color:#006838;border-radius:8px 8px 0 0">📞 Contact</th></tr>
    ${field('Mobile', data.mobile)}
    ${field('WhatsApp', data.whatsapp)}
    ${field('Email', `<a href="mailto:${data.email}" style="color:#006838">${data.email}</a>`)}
  </table>

  <table width="100%" style="background:white;border-radius:8px;border-collapse:collapse;margin-bottom:16px">
    <tr><th colspan="2" style="background:#e8f5e9;padding:12px;text-align:left;color:#006838;border-radius:8px 8px 0 0">🎓 Education & Experience</th></tr>
    ${field('Qualification', data.highestQualification)}
    ${field('Major', data.major)}
    ${field('Institution', data.institution)}
    ${field('Year / CGPA', `${data.yearCompletion} / ${data.cgpa}`)}
    ${field('Experience', data.experience)}
    ${field('Prev. Institution', data.previousInstitution)}
    ${field('Designation', data.designation)}
  </table>

  <table width="100%" style="background:#e8f5e9;border-radius:8px;border-collapse:collapse;margin-bottom:16px">
    <tr><th colspan="2" style="background:#c8e6c9;padding:12px;text-align:left;color:#006838;border-radius:8px 8px 0 0">📎 CV / Resume</th></tr>
    <tr><td colspan="2" style="padding:12px">
      <strong>File:</strong> ${cvFilename}<br>
      <strong>Saved at:</strong> uploads/careers/cvs/<br>
      <em style="color:#666">CV is attached to this email.</em>
    </td></tr>
  </table>

  <p style="text-align:center;color:#888;font-size:13px;margin-top:20px">
    Application received: ${new Date().toLocaleString('en-GB')}
  </p>
</div>
</body></html>`;
}

// ================================================
// POST /api/careers/submit
// ================================================
router.post('/submit', upload.single('cv'), async (req, res) => {
  try {
    const db = req.app.locals.db;
    const b  = req.body;

    console.log('');
    console.log('════════════════════════════════════════');
    console.log('📨 NEW CAREER APPLICATION');
    console.log('   Name    :', b.fullName);
    console.log('   Position:', b.position);
    console.log('   Email   :', b.email);
    console.log('════════════════════════════════════════');

    // CV required
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'CV/Resume file is required' });
    }

    // ── Generate sequential Application ID ──────
    let applicationId;
    try {
      const [rows] = await db.query(
        `SELECT application_id FROM hiring
         WHERE application_id REGEXP '^JOB-[0-9]{3,6}$'
         ORDER BY CAST(SUBSTRING(application_id, 5) AS UNSIGNED) DESC
         LIMIT 1`
      );
      const last = rows.length ? parseInt(rows[0].application_id.replace('JOB-', ''), 10) : 0;
      applicationId = 'JOB-' + String(last + 1).padStart(3, '0');
    } catch {
      const [[{ total }]] = await db.query('SELECT COUNT(*) as total FROM hiring');
      applicationId = 'JOB-' + String(total + 1).padStart(3, '0');
    }

    console.log('🆔 Application ID:', applicationId);

    // ✅ FIX: req.file.path Windows mein absolute path deta hai
    // Hamesha relative path store karo taake download kaam kare
    const relativeCvPath = `uploads/careers/cvs/${req.file.filename}`;

    // ── Save to `hiring` table ───────────────────
    await db.query(
      `INSERT INTO hiring (
        application_id, position, subject_department, preferred_campus,
        full_name, father_name, cnic, dob, gender, marital_status, address,
        mobile, whatsapp, email,
        highest_qualification, major_specialization, institution,
        year_completion, cgpa_percentage,
        experience, previous_institution, designation, responsibilities,
        cv_filename, cv_path, cover_letter,
        source, salary_expectation, available_from, comments,
        status
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        applicationId,
        b.position,
        b.subject        || null,
        b.campuses       || null,
        b.fullName,
        b.fatherName,
        b.cnic,
        b.dob            || null,
        b.gender,
        b.maritalStatus,
        b.address,
        b.mobile,
        b.whatsapp       || null,
        b.email,
        b.highestQualification,
        b.major          || null,
        b.institution    || null,
        b.yearCompletion || null,
        b.cgpa           || null,
        b.experience,
        b.previousInstitution || null,
        b.designation         || null,
        b.responsibilities    || null,
        req.file.filename,
        relativeCvPath,       // ✅ FIX: req.file.path ki jagah relative path
        b.coverLetter         || null,
        b.source              || null,
        b.salaryExpectation   || null,
        b.availableFrom       || null,
        b.comments            || null,
        'pending',
      ]
    );

    console.log('✅ Saved to database');

    const emailData = { ...b, applicationId };

    // ── Email to applicant ───────────────────────
    const sentApplicant = await sendMail({
      from: { name: 'Siddeeq Public School — HR', address: process.env.EMAIL_USER },
      to:   b.email,
      subject: `Application Received — ${b.position} — ${applicationId}`,
      html: applicantEmailHTML(emailData),
    });
    console.log(sentApplicant ? '✅ Applicant email sent' : '⚠️  Applicant email skipped');

    // ── Email to HR ──────────────────────────────
    const hrEmail = process.env.EMAIL_USER;
    const sentHR  = await sendMail({
      from: { name: 'Job Application System', address: process.env.EMAIL_USER },
      to:   hrEmail,
      subject: `🆕 New Application: ${b.position} — ${b.fullName}`,
      html: hrEmailHTML(emailData, req.file.filename),
      attachments: [{
        filename: req.file.originalname,
        path:     req.file.path,
      }],
    });
    console.log(sentHR ? '✅ HR email sent' : '⚠️  HR email skipped');
    console.log('════════════════════════════════════════\n');

    res.json({
      success: true,
      message: 'Application submitted successfully',
      applicationId,
      checkStatusUrl: '/result.html',
    });

  } catch (error) {
    console.error('❌ Career submission error:', error);
    res.status(500).json({
      success: false,
      error:   'Failed to submit application',
      details: error.message,
    });
  }
});

// ================================================
// GET /api/careers/status/:applicationId
// ================================================
router.get('/status/:applicationId', async (req, res) => {
  try {
    const db = req.app.locals.db;
    const [rows] = await db.query(
      `SELECT application_id, position, full_name, email, status,
              DATE_FORMAT(created_at, '%d/%m/%Y %H:%i') AS submission_date
       FROM hiring
       WHERE application_id = ?`,
      [req.params.applicationId]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, error: 'Application not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch status' });
  }
});

module.exports = router;