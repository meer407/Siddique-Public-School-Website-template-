# 🎓 SIDDEEQ PUBLIC SCHOOL - ADMIN MANAGEMENT SYSTEM

Complete backend system with beautiful admin panel for managing Admissions, Hiring, and Alumni.

## 📋 **Features**

### **1. ADMISSION MANAGEMENT** 📝
- View all entry test registrations
- **CRUD Operations** (Create, Read, Update, Delete)
- Search & filter by class, status, campus
- **Excel Export** functionality
- Print registration slips
- Age calculation automation
- Status tracking (Pending/Approved/Rejected)

### **2. HIRING MANAGEMENT** 💼
- Job application management
- **CV Upload & Storage** (PDF, DOC, DOCX)
- **CV Format Preview** (Professional display)
- CRUD operations with file handling
- **Excel Export** with all candidate data
- Status tracking (New/Reviewed/Shortlisted/Rejected/Hired)
- Search & filter applications

### **3. ALUMNI PORTAL** 🎓
- Alumni registration system
- **Admin Approval System** (Approve/Reject)
- **Photo Upload & Management**
- **CV Format Profile View**
- Featured alumni highlighting
- Publish/Unpublish controls
- Excel export
- Complete profile management

### **4. SUPER ADMIN PANEL** 👑
- Manage other administrators
- Create/Update/Delete admin accounts
- Password reset functionality
- Activity logs tracking
- Role-based access control (Super Admin / Admin)

### **5. DASHBOARD** 📊
- Real-time statistics
- Visual charts & graphs
- Recent activity feed
- Trends analysis (last 30 days)
- Class-wise admission stats
- Position-wise hiring stats
- Year-wise alumni stats

---

## 🛠️ **Technology Stack**

- **Backend**: Node.js + Express.js
- **Database**: MySQL
- **File Upload**: Multer
- **Excel Export**: ExcelJS
- **Authentication**: bcrypt.js + Express Sessions
- **Frontend**: Pure HTML/CSS/JavaScript (No frameworks needed)

---

## 📦 **Installation & Setup**

### **Step 1: Install Dependencies**

```bash
# Navigate to project directory
cd sps-admin-system

# Install Node.js packages
npm install
```

### **Step 2: Setup MySQL Database**

1. Create MySQL database:
```sql
CREATE DATABASE sps_admin_db;
```

2. Import database schema:
```bash
mysql -u root -p sps_admin_db < database/schema.sql
```

Or run directly in MySQL:
```bash
mysql -u root -p < database/schema.sql
```

### **Step 3: Configure Environment**

Edit `.env` file and update with your MySQL credentials:

```env
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=sps_admin_db
DB_PORT=3306

# Server Port
PORT=3000
```

### **Step 4: Start the Server**

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

Server will start at: **http://localhost:3000**

---

## 🔐 **Default Login Credentials**

**Super Admin:**
- **Username**: `superadmin`
- **Password**: `SuperAdmin@2026`
- **Email**: admin@siddeeqeen.edu.pk

⚠️ **IMPORTANT**: Change the default password immediately after first login!

---

## 📂 **Project Structure**

```
sps-admin-system/
├── database/
│   └── schema.sql              # MySQL database schema
├── routes/
│   ├── auth.js                 # Authentication routes
│   ├── admission.js            # Admission management
│   ├── hiring.js               # Hiring management
│   ├── alumni.js               # Alumni management
│   ├── admin.js                # Super admin routes
│   └── dashboard.js            # Dashboard statistics
├── views/
│   ├── login.html              # Admin login page
│   ├── dashboard.html          # Main dashboard
│   ├── admission/
│   │   └── index.html          # Admission panel
│   ├── hiring/
│   │   └── index.html          # Hiring panel
│   ├── alumni/
│   │   └── index.html          # Alumni panel
│   └── super-admin/
│       └── index.html          # Super admin panel
├── public/
│   ├── css/                    # Stylesheets
│   ├── js/                     # JavaScript files
│   └── uploads/
│       ├── cvs/                # Uploaded CV files
│       └── photos/             # Alumni photos
├── server.js                   # Main server file
├── package.json                # Dependencies
├── .env                        # Environment config
└── README.md                   # This file
```

---

## 🌐 **API Endpoints**

### **Authentication**
- `POST /api/auth/login` - Admin login
- `POST /api/auth/logout` - Admin logout
- `GET /api/auth/check` - Check session
- `POST /api/auth/change-password` - Change password

### **Admission**
- `GET /api/admission` - Get all admissions
- `GET /api/admission/:id` - Get single admission
- `POST /api/admission` - Create admission
- `PUT /api/admission/:id` - Update admission
- `DELETE /api/admission/:id` - Delete admission
- `GET /api/admission/export/excel` - Export to Excel

### **Hiring**
- `GET /api/hiring` - Get all applications
- `GET /api/hiring/:id` - Get single application
- `POST /api/hiring` - Create application (with CV)
- `PUT /api/hiring/:id` - Update application
- `DELETE /api/hiring/:id` - Delete application
- `GET /api/hiring/:id/cv` - Download CV
- `GET /api/hiring/export/excel` - Export to Excel

### **Alumni**
- `GET /api/alumni` - Get all alumni
- `GET /api/alumni/:id` - Get single alumni
- `POST /api/alumni` - Create alumni (with photo)
- `PUT /api/alumni/:id` - Update alumni
- `DELETE /api/alumni/:id` - Delete alumni
- `POST /api/alumni/:id/approve` - Approve alumni
- `POST /api/alumni/:id/reject` - Reject alumni
- `POST /api/alumni/:id/toggle-featured` - Toggle featured
- `GET /api/alumni/export/excel` - Export to Excel

### **Super Admin**
- `GET /api/admin` - Get all admins
- `GET /api/admin/:id` - Get single admin
- `POST /api/admin` - Create new admin
- `PUT /api/admin/:id` - Update admin
- `DELETE /api/admin/:id` - Delete admin
- `POST /api/admin/:id/reset-password` - Reset password
- `GET /api/admin/logs/activity` - Get activity logs

### **Dashboard**
- `GET /api/dashboard/stats` - Get all statistics
- `GET /api/dashboard/admission-by-class` - Class-wise stats
- `GET /api/dashboard/hiring-by-position` - Position-wise stats
- `GET /api/dashboard/alumni-by-year` - Year-wise stats

---

## 🎨 **Design Features**

- ✅ **Green Theme** throughout (Primary: #006838)
- ✅ **Professional Borders** on all components
- ✅ **Responsive Design** (Mobile, Tablet, Desktop)
- ✅ **Smooth Animations** & transitions
- ✅ **Clean Typography**
- ✅ **Intuitive Navigation**
- ✅ **Loading States** & error handling

---

## 💾 **Database Tables**

### **admins**
- Super admin and regular admin accounts
- Password encryption with bcrypt
- Role-based access control

### **admissions**
- Entry test registrations
- Student personal information
- Age calculation & validation
- Status tracking

### **hiring**
- Job applications
- CV file storage
- Professional information
- Application status workflow

### **alumni**
- Alumni registrations
- Photo storage
- Approval system
- Featured alumni management

### **activity_logs**
- Track all admin actions
- Audit trail
- Security monitoring

---

## 🔒 **Security Features**

- ✅ Password hashing (bcrypt)
- ✅ Session-based authentication
- ✅ SQL injection prevention (prepared statements)
- ✅ File upload validation
- ✅ Role-based access control
- ✅ Activity logging
- ✅ CORS protection
- ✅ Input sanitization

---

## 📤 **File Upload Specifications**

### **CV Upload (Hiring)**
- **Allowed formats**: PDF, DOC, DOCX
- **Max size**: 5MB
- **Storage**: `/public/uploads/cvs/`
- **Naming**: `timestamp-randomid-filename.ext`

### **Photo Upload (Alumni)**
- **Allowed formats**: JPG, JPEG, PNG
- **Max size**: 5MB
- **Storage**: `/public/uploads/photos/`
- **Naming**: `alumni-timestamp-randomid.ext`

---

## 📊 **Excel Export Features**

All three modules support Excel export with:
- ✅ Professional formatting
- ✅ Green header row
- ✅ Auto-filter enabled
- ✅ Proper column widths
- ✅ All relevant data included
- ✅ Timestamped filenames

---

## 🚀 **Future Enhancements**

Suggestions for additional features:

1. **Email Notifications**
   - Send email on admission approval
   - Notify candidates about interview
   - Alumni approval notifications

2. **SMS Integration**
   - WhatsApp notifications
   - SMS reminders

3. **Advanced Search**
   - Full-text search
   - Advanced filters
   - Date range filtering

4. **Reports**
   - Monthly reports
   - Annual statistics
   - Custom report generation

5. **Bulk Operations**
   - Bulk approval
   - Bulk delete
   - Bulk status update

---

## 🐛 **Troubleshooting**

### **Database Connection Error**
```
Error: ER_ACCESS_DENIED_ERROR
```
**Solution**: Check `.env` file and verify MySQL credentials

### **Port Already in Use**
```
Error: EADDRINUSE: address already in use :::3000
```
**Solution**: Change `PORT` in `.env` or kill process on port 3000

### **File Upload Error**
```
Error: Unexpected field
```
**Solution**: Ensure upload directory has write permissions:
```bash
chmod 755 public/uploads
chmod 755 public/uploads/cvs
chmod 755 public/uploads/photos
```

---

## 📞 **Support**

For issues or questions:
- Check console logs for detailed errors
- Verify database connection
- Ensure all dependencies are installed
- Check file permissions

---

## 📝 **License**

Proprietary - Siddeeq Public School © 2026

---

## 👨‍💻 **Developer Notes**

### **Adding New Admin**
Use Super Admin panel or run SQL:
```sql
INSERT INTO admins (username, email, password, full_name, role, status) 
VALUES ('newadmin', 'admin@example.com', '$2a$10$hash', 'New Admin', 'admin', 'active');
```

### **Resetting Super Admin Password**
```sql
UPDATE admins 
SET password = '$2a$10$8K1p/a0dL4TNFz9.X8v2Ae.LQ0kE7mZ9WVuZH6ZJ9qNUf/0Fq6S4W' 
WHERE username = 'superadmin';
```
(This sets password to: SuperAdmin@2026)

---

**Built with ❤️ for Siddeeq Public School**