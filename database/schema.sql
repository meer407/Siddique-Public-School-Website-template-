-- ================================================
-- SIDDEEQ PUBLIC SCHOOL - ADMIN SYSTEM DATABASE
-- MySQL Database Schema (Fixed & Optimized)
-- ================================================

-- Create Database
CREATE DATABASE IF NOT EXISTS sps_admin_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sps_admin_db;

-- ================================================
-- ADMINS TABLE (Super Admin & Admin Users)
-- ================================================
CREATE TABLE IF NOT EXISTS admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role ENUM('super_admin', 'admin') DEFAULT 'admin',
    status ENUM('active', 'inactive') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    INDEX idx_username (username),
    INDEX idx_role (role),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert Default Super Admin
-- Username: superadmin
-- Password: SuperAdmin@2026 (plain text for now - change after first login!)
INSERT INTO admins (username, email, password, full_name, role, status) VALUES
('superadmin', 'admin@siddeeqeen.edu.pk', 'SuperAdmin@2026', 'Super Administrator', 'super_admin', 'active');

-- ================================================
-- ADMISSIONS TABLE (Entry Test Applications)
-- ================================================
CREATE TABLE IF NOT EXISTS admissions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    registration_id VARCHAR(50) UNIQUE NOT NULL,
    class_applied VARCHAR(50) NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    campus VARCHAR(100) NOT NULL,
    dob DATE NOT NULL,
    student_name VARCHAR(150) NOT NULL,
    father_name VARCHAR(150) NOT NULL,
    cnic_bform VARCHAR(20) NOT NULL,
    previous_class VARCHAR(50) DEFAULT NULL,
    previous_school VARCHAR(200) DEFAULT NULL,
    whatsapp VARCHAR(20) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    landline VARCHAR(20) DEFAULT NULL,
    email VARCHAR(150) DEFAULT NULL,
    address TEXT NOT NULL,
    age_years INT DEFAULT NULL,
    age_months INT DEFAULT NULL,
    age_decimal DECIMAL(5,2) DEFAULT NULL,
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_registration_id (registration_id),
    INDEX idx_class (class_applied),
    INDEX idx_status (status),
    INDEX idx_created (created_at),
    INDEX idx_composite (class_applied, status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ================================================
-- HIRING TABLE (Job Applications)
-- ================================================
CREATE TABLE IF NOT EXISTS hiring (
    id INT AUTO_INCREMENT PRIMARY KEY,
    application_id VARCHAR(50) UNIQUE NOT NULL,
    position VARCHAR(100) NOT NULL,
    subject_department VARCHAR(150) NOT NULL,
    preferred_campus TEXT,
    
    -- Personal Information
    full_name VARCHAR(150) NOT NULL,
    father_name VARCHAR(150) NOT NULL,
    cnic VARCHAR(20) NOT NULL,
    dob DATE NOT NULL,
    gender ENUM('Male', 'Female', 'Other') NOT NULL,
    marital_status VARCHAR(50) NOT NULL,
    address TEXT NOT NULL,
    
    -- Contact Information
    mobile VARCHAR(20) NOT NULL,
    whatsapp VARCHAR(20) DEFAULT NULL,
    email VARCHAR(150) NOT NULL,
    
    -- Educational Qualifications
    highest_qualification VARCHAR(100) NOT NULL,
    major_specialization VARCHAR(150) NOT NULL,
    institution VARCHAR(200) NOT NULL,
    year_completion INT NOT NULL,
    cgpa_percentage VARCHAR(20) NOT NULL,
    
    -- Professional Experience
    experience VARCHAR(50) NOT NULL,
    previous_institution VARCHAR(200) DEFAULT NULL,
    designation VARCHAR(150) DEFAULT NULL,
    responsibilities TEXT DEFAULT NULL,
    
    -- Files
    cv_filename VARCHAR(255) NOT NULL,
    cv_path VARCHAR(500) NOT NULL,
    cover_letter TEXT DEFAULT NULL,
    
    -- Additional Information
    source VARCHAR(100) DEFAULT NULL,
    salary_expectation VARCHAR(100) DEFAULT NULL,
    available_from DATE DEFAULT NULL,
    comments TEXT DEFAULT NULL,
    
    status ENUM('new', 'reviewed', 'shortlisted', 'interviewed', 'rejected', 'hired') DEFAULT 'new',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_application_id (application_id),
    INDEX idx_position (position),
    INDEX idx_status (status),
    INDEX idx_created (created_at),
    INDEX idx_composite (position, status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ================================================
-- ALUMNI TABLE (Alumni Registration & Profiles)
-- ================================================
CREATE TABLE IF NOT EXISTS alumni (
    id INT AUTO_INCREMENT PRIMARY KEY,
    alumni_id VARCHAR(50) UNIQUE NOT NULL,
    
    -- Personal Information
    full_name VARCHAR(150) NOT NULL,
    father_name VARCHAR(150) NOT NULL,
    dob DATE NOT NULL,
    cnic VARCHAR(20) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    address TEXT NOT NULL,
    
    -- Profile Photo
    photo_filename VARCHAR(255) DEFAULT NULL,
    photo_path VARCHAR(500) DEFAULT NULL,
    
    -- Academic Information
    admission_year INT NOT NULL,
    class_joined VARCHAR(50) NOT NULL,
    graduation_year INT NOT NULL,
    last_class_passed VARCHAR(50) NOT NULL,
    campus VARCHAR(100) DEFAULT NULL,
    
    -- Higher Education
    highest_degree VARCHAR(100) DEFAULT NULL,
    field_of_study VARCHAR(150) DEFAULT NULL,
    university VARCHAR(200) DEFAULT NULL,
    
    -- Professional Information
    current_status VARCHAR(50) NOT NULL,
    profession VARCHAR(100) DEFAULT NULL,
    job_title VARCHAR(150) DEFAULT NULL,
    company VARCHAR(200) DEFAULT NULL,
    years_experience VARCHAR(50) DEFAULT NULL,
    industry VARCHAR(100) DEFAULT NULL,
    bio TEXT DEFAULT NULL,
    achievements TEXT DEFAULT NULL,
    
    -- Social Media Links
    facebook_url VARCHAR(255) DEFAULT NULL,
    linkedin_url VARCHAR(255) DEFAULT NULL,
    twitter_url VARCHAR(255) DEFAULT NULL,
    instagram_url VARCHAR(255) DEFAULT NULL,
    
    -- Additional Information
    motivation TEXT DEFAULT NULL,
    contribution TEXT DEFAULT NULL,
    
    -- Approval Status
    status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
    is_featured BOOLEAN DEFAULT FALSE,
    is_published BOOLEAN DEFAULT FALSE,
    
    approved_by INT NULL,
    approved_at TIMESTAMP NULL,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_alumni_id (alumni_id),
    INDEX idx_email (email),
    INDEX idx_status (status),
    INDEX idx_graduation_year (graduation_year),
    INDEX idx_featured (is_featured),
    INDEX idx_published (is_published),
    INDEX idx_composite (graduation_year, status, is_published),
    FOREIGN KEY (approved_by) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ================================================
-- ACTIVITY LOGS TABLE (Track All Admin Actions)
-- ================================================
CREATE TABLE IF NOT EXISTS activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT NULL,
    action VARCHAR(50) NOT NULL,
    module VARCHAR(50) NOT NULL,
    record_id INT DEFAULT NULL,
    description TEXT DEFAULT NULL,
    ip_address VARCHAR(50) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_admin (admin_id),
    INDEX idx_module (module),
    INDEX idx_action (action),
    INDEX idx_created (created_at),
    INDEX idx_composite (module, action, created_at),
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ================================================
-- SYSTEM SETTINGS TABLE
-- ================================================
CREATE TABLE IF NOT EXISTS settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    description VARCHAR(255) DEFAULT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_key (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert Default Settings
INSERT INTO settings (setting_key, setting_value, description) VALUES
('school_name', 'Siddeeq Public School', 'School Name'),
('school_email', 'info@siddeeqeen.edu.pk', 'School Email'),
('school_phone', '+92 51 4841494-98', 'School Phone'),
('admission_open', 'true', 'Are admissions currently open?'),
('hiring_open', 'true', 'Is hiring currently active?'),
('alumni_registration_open', 'true', 'Can alumni register?');

-- ================================================
-- SAMPLE DATA FOR TESTING
-- ================================================

-- Sample Admission Entry (For Testing)
INSERT INTO admissions (
    registration_id, class_applied, gender, campus, dob, 
    student_name, father_name, cnic_bform, 
    whatsapp, mobile, email, address,
    age_years, age_months, age_decimal, status
) VALUES 
(
    'SPS-2026-001', 'Grade 6', 'Male', 'Main Campus', '2014-03-15',
    'Ahmed Khan', 'Muhammad Khan', '61101-1234567-1',
    '03001234567', '03001234567', 'ahmed@example.com', 'House 123, Street 5, F-10/3, Islamabad',
    11, 10, 11.83, 'pending'
),
(
    'SPS-2026-002', 'Grade 8', 'Female', 'Girls Campus', '2012-05-20',
    'Fatima Ali', 'Ali Ahmed', '61101-7654321-2',
    '03009876543', '03009876543', 'fatima@example.com', 'Flat 45, G-11/1, Islamabad',
    13, 8, 13.67, 'pending'
),
(
    'SPS-2026-003', 'Grade 7', 'Male', 'Main Campus', '2013-08-10',
    'Hassan Raza', 'Raza Khan', '61101-9876543-3',
    '03111234567', '03111234567', 'hassan@example.com', 'House 67, I-8/2, Islamabad',
    12, 5, 12.42, 'approved'
);

-- Sample Hiring Applications (For Testing)
INSERT INTO hiring (
    application_id, position, subject_department, preferred_campus,
    full_name, father_name, cnic, dob, gender, marital_status, address,
    mobile, whatsapp, email,
    highest_qualification, major_specialization, institution, year_completion, cgpa_percentage,
    experience, cv_filename, cv_path, status
) VALUES 
(
    'JOB-2026-001', 'Secondary Teacher', 'Mathematics', 'Main Campus, Girls Campus',
    'Sara Ahmed', 'Ahmed Ali', '12345-1234567-1', '1995-05-20', 'Female', 'Single', 'House 456, G-10/4, Islamabad',
    '03211234567', '03211234567', 'sara.ahmed@example.com',
    'Master\'s Degree', 'Mathematics', 'Quaid-i-Azam University', 2020, '3.8 CGPA',
    '3-5 years', 'sara_ahmed_cv.pdf', '/uploads/cvs/sara_ahmed_cv.pdf', 'new'
),
(
    'JOB-2026-002', 'Primary Teacher', 'English', 'Girls Campus',
    'Ayesha Khan', 'Khan Muhammad', '54321-7654321-2', '1993-08-15', 'Female', 'Married', 'House 789, F-7/3, Islamabad',
    '03331234567', '03331234567', 'ayesha.khan@example.com',
    'Bachelor\'s Degree', 'English Literature', 'Punjab University', 2018, '3.5 CGPA',
    '5+ years', 'ayesha_khan_cv.pdf', '/uploads/cvs/ayesha_khan_cv.pdf', 'shortlisted'
);

-- Sample Alumni Registrations (For Testing)
INSERT INTO alumni (
    alumni_id, full_name, father_name, dob, cnic, email, phone, address,
    admission_year, class_joined, graduation_year, last_class_passed, campus,
    highest_degree, field_of_study, university,
    current_status, profession, job_title, company, years_experience, industry,
    bio, status, is_featured, is_published
) VALUES 
(
    'ALM-2026-001', 'Dr. Ahmed Hassan', 'Hassan Ali', '1992-01-15', 
    '12345-1234567-1', 'ahmed.hassan@example.com', '03331234567', 'House 789, DHA Phase 5, Lahore',
    2002, 'Class 6', 2010, 'Class 10', 'Main Campus',
    'MBBS', 'Medicine', 'King Edward Medical University',
    'Employed', 'Doctor', 'Medical Director', 'Mayo Hospital', '10+ years', 'Healthcare',
    'Distinguished cardio surgeon with 12+ years of experience in interventional cardiology.', 
    'approved', TRUE, TRUE
),
(
    'ALM-2026-002', 'Eng. Sarah Khan', 'Khan Ahmed', '1995-06-20',
    '54321-7654321-2', 'sarah.khan@example.com', '03451234567', 'House 234, Bahria Town, Islamabad',
    2005, 'Class 6', 2013, 'Class 10', 'Girls Campus',
    'Master\'s in Engineering', 'Computer Science', 'NUST',
    'Employed', 'Software Engineer', 'Senior Engineer', 'Systems Limited', '5-7 years', 'Technology',
    'Passionate software engineer specializing in cloud architecture and microservices.',
    'approved', FALSE, TRUE
),
(
    'ALM-2026-003', 'Ali Raza', 'Raza Muhammad', '1998-03-10',
    '98765-4321098-3', 'ali.raza@example.com', '03121234567', 'House 567, E-11/2, Islamabad',
    2008, 'Class 6', 2016, 'Class 10', 'Main Campus',
    'BBA', 'Business Administration', 'IBA Karachi',
    'Self-Employed', 'Entrepreneur', 'Founder & CEO', 'TechStartup Pvt Ltd', '3-5 years', 'Technology',
    'Young entrepreneur building innovative tech solutions for Pakistani market.',
    'pending', FALSE, FALSE
);

-- ================================================
-- STATISTICS VIEWS (Optional - For Reporting)
-- ================================================

-- Admission Statistics View
CREATE OR REPLACE VIEW v_admission_stats AS
SELECT 
    class_applied,
    gender,
    campus,
    status,
    COUNT(*) as total,
    DATE(created_at) as registration_date
FROM admissions
GROUP BY class_applied, gender, campus, status, DATE(created_at);

-- Hiring Statistics View
CREATE OR REPLACE VIEW v_hiring_stats AS
SELECT 
    position,
    subject_department,
    status,
    COUNT(*) as total,
    DATE(created_at) as application_date
FROM hiring
GROUP BY position, subject_department, status, DATE(created_at);

-- Alumni Statistics View
CREATE OR REPLACE VIEW v_alumni_stats AS
SELECT 
    graduation_year,
    current_status,
    profession,
    status,
    COUNT(*) as total
FROM alumni
GROUP BY graduation_year, current_status, profession, status;

-- ================================================
-- DATABASE SETUP COMPLETE
-- ================================================
-- 
-- NEXT STEPS:
-- 1. Run this entire file in phpMyAdmin or MySQL CLI
-- 2. Login with: username=superadmin, password=SuperAdmin@2026
-- 3. Change the super admin password immediately!
-- 4. Start using the system
-- 
-- ================================================