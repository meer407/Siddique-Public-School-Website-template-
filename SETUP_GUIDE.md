# 🚀 COMPLETE SETUP GUIDE

Step-by-step installation guide for Siddeeq Public School Admin System

---

## ✅ **Prerequisites**

Before starting, make sure you have:

1. **Node.js** (v14 or higher)
   - Download from: https://nodejs.org/
   - Check version: `node --version`

2. **MySQL Server** (v5.7 or higher)
   - Download from: https://dev.mysql.com/downloads/
   - Or use XAMPP/WAMP/MAMP
   - Check version: `mysql --version`

3. **Text Editor/IDE**
   - VS Code (recommended)
   - Or any other code editor

4. **Terminal/Command Prompt**
   - Windows: CMD or PowerShell
   - Mac/Linux: Terminal

---

## 📥 **Step 1: Extract Files**

1. Extract the `sps-admin-system` folder to your desired location
2. Example locations:
   - Windows: `C:\xampp\htdocs\sps-admin-system`
   - Mac: `/Applications/MAMP/htdocs/sps-admin-system`
   - Linux: `/var/www/html/sps-admin-system`

---

## 🗄️ **Step 2: Setup MySQL Database**

### **Option A: Using phpMyAdmin (Easy)**

1. Start XAMPP/WAMP/MAMP
2. Open phpMyAdmin (usually http://localhost/phpmyadmin)
3. Click "New" to create database
4. Database name: `sps_admin_db`
5. Collation: `utf8mb4_unicode_ci`
6. Click "Create"
7. Select the database
8. Click "Import" tab
9. Choose file: `database/schema.sql`
10. Click "Go"
11. Wait for success message

### **Option B: Using Command Line**

```bash
# Open terminal/command prompt

# 1. Login to MySQL
mysql -u root -p
# Enter your MySQL root password

# 2. Create database
CREATE DATABASE sps_admin_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
exit;

# 3. Import schema
mysql -u root -p sps_admin_db < database/schema.sql
# Enter password again

# 4. Verify (optional)
mysql -u root -p sps_admin_db
SHOW TABLES;
exit;
```

**You should see these tables:**
- admins
- admissions
- hiring
- alumni
- activity_logs
- settings

---

## ⚙️ **Step 3: Configure Environment**

1. Open `.env` file in text editor
2. Update these values:

```env
# Your MySQL Password
DB_PASSWORD=your_mysql_root_password_here

# If MySQL is on different port (default is 3306)
DB_PORT=3306

# If you want different server port (default is 3000)
PORT=3000
```

3. Save the file

**Example .env:**
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=mypassword123
DB_NAME=sps_admin_db
DB_PORT=3306
PORT=3000
```

---

## 📦 **Step 4: Install Dependencies**

1. Open terminal/command prompt
2. Navigate to project folder:

```bash
# Windows
cd C:\xampp\htdocs\sps-admin-system

# Mac
cd /Applications/MAMP/htdocs/sps-admin-system

# Linux
cd /var/www/html/sps-admin-system
```

3. Install packages:

```bash
npm install
```

This will install all required packages (Express, MySQL2, Multer, etc.)

**Wait for installation to complete** (may take 1-2 minutes)

---

## 🚀 **Step 5: Start the Server**

### **Development Mode** (Recommended for testing)

```bash
npm run dev
```

**You should see:**
```
==========================================================
🚀 SIDDEEQ PUBLIC SCHOOL - ADMIN SYSTEM
==========================================================
📡 Server running on: http://localhost:3000
🔐 Admin Login: http://localhost:3000/admin
🌐 Environment: development
📊 Database: sps_admin_db
==========================================================

📋 Default Super Admin Credentials:
   Username: superadmin
   Password: SuperAdmin@2026
   (Change password after first login!)
==========================================================
```

### **Production Mode**

```bash
npm start
```

---

## 🔐 **Step 6: Login to Admin Panel**

1. Open web browser
2. Go to: **http://localhost:3000/admin**
3. Login with default credentials:
   - **Username**: `superadmin`
   - **Password**: `SuperAdmin@2026`

4. **IMPORTANT**: Change password immediately after login!

---

## ✨ **Step 7: Verify Everything Works**

### **Test Checklist:**

1. ✅ Login successful
2. ✅ Dashboard loads with statistics
3. ✅ Can access Admission panel
4. ✅ Can access Hiring panel
5. ✅ Can access Alumni panel
6. ✅ Can access Super Admin panel
7. ✅ Excel export works
8. ✅ File upload works

---

## 🔧 **Common Issues & Solutions**

### **Issue 1: Cannot connect to MySQL**

**Error:**
```
Error: connect ECONNREFUSED 127.0.0.1:3306
```

**Solutions:**
1. Make sure MySQL server is running
   - XAMPP: Start "MySQL" module
   - Windows Services: Start "MySQL" service
2. Check MySQL port in `.env` file
3. Verify MySQL credentials

---

### **Issue 2: Port 3000 already in use**

**Error:**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solutions:**

**Option A**: Change port in `.env`:
```env
PORT=3001
```

**Option B**: Kill process on port 3000:

**Windows:**
```bash
netstat -ano | findstr :3000
taskkill /PID [PID_NUMBER] /F
```

**Mac/Linux:**
```bash
lsof -i :3000
kill -9 [PID]
```

---

### **Issue 3: Database tables not created**

**Error:**
```
Error: Table 'sps_admin_db.admins' doesn't exist
```

**Solution:**
Re-import database schema:
```bash
mysql -u root -p sps_admin_db < database/schema.sql
```

---

### **Issue 4: File upload fails**

**Error:**
```
Error: EACCES: permission denied
```

**Solution:**
Set folder permissions:

**Windows:**
- Right-click on `public/uploads` folder
- Properties → Security → Edit
- Give "Full Control" to your user

**Mac/Linux:**
```bash
chmod -R 755 public/uploads
```

---

### **Issue 5: npm install fails**

**Error:**
```
npm ERR! code ENOENT
```

**Solutions:**
1. Delete `node_modules` folder
2. Delete `package-lock.json` file
3. Run `npm install` again

If still fails:
```bash
npm cache clean --force
npm install
```

---

## 🌐 **Accessing from Other Devices**

To access admin panel from another computer on same network:

1. Find your computer's IP address:
   - Windows: `ipconfig`
   - Mac/Linux: `ifconfig`

2. Edit `.env`:
```env
FRONTEND_URL=http://your-ip-address:3000
```

3. Access from other device:
```
http://your-ip-address:3000/admin
```

---

## 📱 **Mobile Access**

The admin panel is fully responsive and works on:
- ✅ Smartphones (iOS, Android)
- ✅ Tablets (iPad, Android tablets)
- ✅ Desktop browsers

---

## 🔐 **Security Recommendations**

### **For Production Deployment:**

1. **Change all default passwords**
   ```sql
   UPDATE admins SET password = 'new_hashed_password' WHERE username = 'superadmin';
   ```

2. **Update JWT Secret** in `.env`:
   ```env
   JWT_SECRET=your_random_long_secret_key_here
   SESSION_SECRET=another_random_secret_key_here
   ```

3. **Enable HTTPS** (use SSL certificate)

4. **Restrict database access**
   - Don't use root user
   - Create dedicated MySQL user

5. **Enable firewall**

6. **Regular backups**
   ```bash
   mysqldump -u root -p sps_admin_db > backup_$(date +%Y%m%d).sql
   ```

---

## 📊 **Database Backup**

### **Manual Backup:**
```bash
mysqldump -u root -p sps_admin_db > backup.sql
```

### **Restore Backup:**
```bash
mysql -u root -p sps_admin_db < backup.sql
```

### **Automated Daily Backup (Linux):**
```bash
# Add to crontab
0 2 * * * mysqldump -u root -pYOURPASSWORD sps_admin_db > /backups/sps_$(date +\%Y\%m\%d).sql
```

---

## 🎯 **Next Steps**

1. ✅ Change default super admin password
2. ✅ Create additional admin accounts (if needed)
3. ✅ Configure email settings (optional)
4. ✅ Test all features
5. ✅ Train staff on how to use system
6. ✅ Setup regular backups
7. ✅ Monitor activity logs

---

## 📞 **Getting Help**

If you encounter issues:

1. Check console logs for errors
2. Verify database connection
3. Check file permissions
4. Review `.env` configuration
5. Restart server
6. Clear browser cache

---

## 🎉 **Success!**

Your admin system is now ready to use!

Access your admin panel at:
**http://localhost:3000/admin**

Default credentials:
- Username: `superadmin`
- Password: `SuperAdmin@2026`

**Enjoy managing your school data! 🚀**