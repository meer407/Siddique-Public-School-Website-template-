// ================================================
// ALUMNI FORM - BACKEND INTEGRATION (FIXED)
// ================================================

console.log('🔄 Loading Alumni Backend Integration...');

document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('alumniForm');
  
  if (!form) {
    console.warn('❌ Alumni form not found');
    return;
  }
  
  console.log('✅ Alumni form found, setting up integration...');
  
  // Override form submit
  form.addEventListener('submit', async function(e) {
    e.preventDefault();
    console.log('📤 Submitting alumni form to backend...');
    
    const submitBtn = form.querySelector('[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ Submitting...';
    submitBtn.style.cursor = 'wait';
    
    try {
      // Get photo file
      const photoInput = document.getElementById('photoInput');
      const photoFile = photoInput?.files[0];
      
      // ✅ FIXED: Get alumni ID field (new field at position 4)
      const alumniIdInput = document.getElementById('alumniIdInput');
      
      // Get all form inputs by index
      const inputs = form.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input[type="date"]');
      const selects = form.querySelectorAll('select');
      const textareas = form.querySelectorAll('textarea');
      const socialInputs = form.querySelectorAll('.social-input input[type="url"]');
      
      // ✅ FIXED MAPPING: Alumni ID ab 5th input hai (CNIC ke baad)
      const data = {
        // ✅ Use user-entered Alumni ID (SPS-2026-001 format)
        alumniId: alumniIdInput?.value || 'ALM-' + Date.now(),
        
        // Personal Information
        // inputs[0] = Full Name
        // inputs[1] = Father Name  
        // inputs[2] = DOB
        // inputs[3] = CNIC
        // inputs[4] = Alumni ID (NEW - isliye skip karo)
        // inputs[5] = Email ✅
        // inputs[6] = Phone ✅
        // inputs[7] = Address ✅
        fullName: inputs[0]?.value || '',
        fatherName: inputs[1]?.value || '',
        dob: inputs[2]?.value || '',
        cnic: inputs[3]?.value || '',
        // ⚠️ Skip inputs[4] - wo alumni ID hai
        email: inputs[5]?.value || '',      // ✅ FIXED: 4→5
        phone: inputs[6]?.value || '',      // ✅ FIXED: 5→6
        address: inputs[7]?.value || '',    // ✅ FIXED: 6→7
        
        // Academic Information (selects 0-4)
        admissionYear: selects[0]?.value || '',
        classJoined: selects[1]?.value || '',
        graduationYear: selects[2]?.value || '',
        lastClass: selects[3]?.value || '',
        campus: selects[4]?.value || '',
        
        // Higher Education 
        // inputs[8] = Field of Study ✅
        // inputs[9] = University ✅
        degree: selects[5]?.value || '',
        field: inputs[8]?.value || '',      // ✅ FIXED: 7→8
        university: inputs[9]?.value || '',  // ✅ FIXED: 8→9
        
        // Professional Information
        // inputs[10] = Job Title ✅
        // inputs[11] = Company ✅
        status: selects[6]?.value || '',
        profession: selects[7]?.value || '',
        jobTitle: inputs[10]?.value || '',   // ✅ FIXED: 9→10
        company: inputs[11]?.value || '',    // ✅ FIXED: 10→11
        experience: selects[8]?.value || '',
        industry: selects[9]?.value || '',
        
        // Bio/Achievements (textareas)
        bio: textareas[0]?.value || '',
        achievements: '', 
        
        // Social Media Links
        facebook: socialInputs[0]?.value || '',
        linkedin: socialInputs[1]?.value || '',
        twitter: socialInputs[2]?.value || '',
        instagram: socialInputs[3]?.value || '',
        
        // Additional Information
        motivation: textareas[1]?.value || '',
        contribution: textareas[2]?.value || ''
      };
      
      console.log('📋 Form data collected:', data);
      console.log('🆔 Alumni ID:', data.alumniId);
      
      // Create FormData for file upload
      const uploadData = new FormData();
      
      // Add photo if selected
      if (photoFile) {
        console.log('📸 Photo file found:', photoFile.name);
        uploadData.append('photo', photoFile);
      }
      
      // Add data as JSON string
      uploadData.append('data', JSON.stringify(data));
      
      // Send to backend
      console.log('🚀 Sending to backend...');
      const response = await fetch('http://localhost:3000/api/alumni', {
        method: 'POST',
        credentials: 'include',
        body: uploadData
      });
      
      const result = await response.json();
      console.log('📥 Backend response:', result);
      
      if (result.success) {
        console.log('✅ SUCCESS! Database ID:', result.id);
        
        // Show success message
        alert(`✅ Registration Submitted Successfully!\n\n` +
              `Your application has been received.\n` +
              `SPS Admission ID: ${data.alumniId}\n\n` +
              `You will be notified once the admin reviews your application.`);
        
        // Close modal
        const modal = document.getElementById('registerModal');
        if (modal) {
          modal.classList.remove('active');
          document.body.style.overflow = 'auto';
        }
        
        // Reset form
        form.reset();
        
        // Reset photo preview
        const photoPreview = document.getElementById('photoPreview');
        if (photoPreview) {
          photoPreview.innerHTML = '<span class="photo-placeholder">👤</span>';
        }
        
        // Reset alumni ID hint
        const hint = document.getElementById('alumniIdHint');
        if (hint) {
          hint.innerHTML = '📋 Apna Admission ID enter karein jo school ne diya tha (format: SPS-YYYY-XXX)';
          hint.style.background = '#e8f5e9';
          hint.style.borderLeftColor = '#006838';
          hint.style.color = '#4a4a4a';
        }
        
        if (alumniIdInput) {
          alumniIdInput.style.borderColor = '#e0e0e0';
          alumniIdInput.style.boxShadow = 'none';
        }
        
      } else {
        console.error('❌ Backend error:', result.error);
        alert(`❌ Submission Failed\n\nError: ${result.error}\n\nPlease try again.`);
      }
      
    } catch (error) {
      console.error('❌ Submission error:', error);
      alert(`❌ Could not connect to server.\n\n` +
            `Error: ${error.message}\n\n` +
            `Please check:\n` +
            `1. Server is running (node server.js)\n` +
            `2. You opened: http://localhost:3000/ALUMIA.html`);
    } finally {
      // Reset button
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
      submitBtn.style.cursor = 'pointer';
    }
  }, true); // Use capture phase
  
  console.log('✅ Alumni Integration Ready!');
});