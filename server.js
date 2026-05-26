// ================================================
// SIDDEEQ PUBLIC SCHOOL - MAIN SERVER FILE
// COMPLETELY CLEAN VERSION - NO DUPLICATES
// ================================================

require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');

const app = express();
const PORT = process.env.PORT || 3000;

// ================================================
// MIDDLEWARE
// ================================================

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:8080',
  credentials: true
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

app.use(session({
  secret: process.env.SESSION_SECRET || 'sps_session_secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Static Files
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'views')));
app.use(express.static(path.join(__dirname)));

// ================================================
// DATABASE
// ================================================

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sps_admin_db',
  port: process.env.DB_PORT || 3306,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

pool.getConnection()
  .then(connection => {
    console.log('✅ Database connected successfully!');
    connection.release();
  })
  .catch(err => {
    console.error('❌ Database connection failed:', err.message);
    process.exit(1);
  });

app.locals.db = pool;

// ================================================
// AUTH MIDDLEWARE
// ================================================

const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.adminId) {
    return next();
  }
  res.status(401).json({ error: 'Unauthorized' });
};

const isSuperAdmin = (req, res, next) => {
  if (req.session && req.session.adminRole === 'super_admin') {
    return next();
  }
  res.status(403).json({ error: 'Forbidden' });
};

// ================================================
// IMPORT ROUTES
// ================================================

const authRoutes      = require('./routes/auth');
const admissionRoutes = require('./routes/admission');
const hiringRoutes    = require('./routes/hiring');
const alumniRoutes    = require('./routes/alumni');
const adminRoutes     = require('./routes/admin');
const dashboardRoutes = require('./routes/dashboard');
const resultRoutes    = require('./routes/result'); // ✅ Result route
const marksRoutes     = require('./routes/marks');  // ✅ Entry Test Marks
const careersRoutes   = require('./routes/careers'); // ✅ Public careers form
const notificationsRoutes = require('./routes/Notification');//Notication

// ================================================
// REGISTER API ROUTES - ONCE ONLY!
// ================================================

// 1. Auth (public)
app.use('/api/auth', authRoutes);

// 2. Dashboard (protected)
app.use('/api/dashboard', isAuthenticated, dashboardRoutes);

// 3. Admin (super admin only)
app.use('/api/admin', isAuthenticated, isSuperAdmin, adminRoutes);

// 4. Admission (public POST, protected GET/PUT/DELETE)
app.use('/api/admission', (req, res, next) => {
  if (req.method === 'POST' && req.path === '/') {
    console.log('✅ PUBLIC: Admission form submission');
    return next();
  }
  return isAuthenticated(req, res, next);
}, admissionRoutes);

// 5. Hiring (public POST, protected GET/PUT/DELETE)
app.use('/api/hiring', (req, res, next) => {
  if (req.method === 'POST' && req.path === '/') {
    console.log('✅ PUBLIC: Job application submission');
    return next();
  }
  return isAuthenticated(req, res, next);
}, hiringRoutes);

// 6. Alumni (public POST, protected GET/PUT/DELETE)
app.use('/api/alumni', (req, res, next) => {
  if (req.method === 'POST' && req.path === '/') {
    console.log('✅ PUBLIC: Alumni registration');
    return next();
  }
  return isAuthenticated(req, res, next);
}, alumniRoutes);

// 7. ✅ Careers (fully public — job application form)
app.use('/api/careers', careersRoutes);
// Notifications (public GET, protected POST/DELETE)
app.use('/api/notifications', isAuthenticated, notificationsRoutes);

// 8. ✅ Result (fully public - no login required)
app.use('/api/result', resultRoutes);

// 8. ✅ Marks (protected - admin only)
app.use('/api/marks', isAuthenticated, marksRoutes);

// ================================================
// HTML ROUTES
// ================================================

app.get('/admin', (req, res) => {
  if (req.session && req.session.adminId) {
    return res.redirect('/admin/dashboard');
  }
  res.sendFile(path.join(__dirname, 'views/login.html'));
});

app.get('/admin/dashboard', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, 'views/dashboard.html'));
});

app.get('/admin/admission', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, 'views/admission/index.html'));
});

app.get('/admin/hiring', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, 'views/hiring/index.html'));
});

app.get('/admin/alumni', isAuthenticated, (req, res) => {
  res.sendFile(path.join(__dirname, 'views/alumni/index.html'));
});

app.get('/admin/super-admin', isAuthenticated, isSuperAdmin, (req, res) => {
  res.sendFile(path.join(__dirname, 'views/super-admin/index.html'));
});

// ✅ Result page (public - no login required)
app.get('/result', (req, res) => {
  res.sendFile(path.join(__dirname, 'views/result.html'));
});

// ================================================
// ERROR HANDLERS
// ================================================

app.use((req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, error: 'Not Found' });
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// ================================================
// SHUTDOWN
// ================================================

const gracefulShutdown = async () => {
  console.log('\n🛑 Shutting down gracefully...');
  try {
    await pool.end();
    console.log('✅ Database connections closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// ================================================
// START
// ================================================

app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('🚀 SIDDEEQ PUBLIC SCHOOL - ADMIN SYSTEM');
  console.log('='.repeat(60));
  console.log(`📡 Server: http://localhost:${PORT}`);
  console.log(`🔐 Admin: http://localhost:${PORT}/admin`);
  console.log(`📋 Result: http://localhost:${PORT}/result`);
  console.log(`📊 Database: ${process.env.DB_NAME || 'sps_admin_db'}`);
  console.log('='.repeat(60));
  console.log('\n✅ PUBLIC ROUTES (No Auth Required):');
  console.log('   POST /api/admission');
  console.log('   POST /api/hiring');
  console.log('   POST /api/alumni');
  console.log('   GET  /api/result/job');
  console.log('   GET  /api/result/admission\n   GET/POST /api/marks');
  console.log('\n🔒 PROTECTED ROUTES (Auth Required):');
  console.log('   GET/PUT/DELETE /api/admission');
  console.log('   GET/PUT/DELETE /api/hiring');
  console.log('   GET/PUT/DELETE /api/alumni');
  console.log('   ALL /api/dashboard');
  console.log('   ALL /api/admin');
  console.log('='.repeat(60) + '\n');
});

module.exports = app;