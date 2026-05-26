// ============================================
// CAREER FORM - COMPLETE VALIDATION & BACKEND FIX
// Add this to your Careers.html BEFORE </body>
// ============================================

document.addEventListener('DOMContentLoaded', function() {
  const applicationForm = document.getElementById('applicationForm');
  const successModal = document.getElementById('successModal');
  
  // ============================================
  // FIX 1: CAMPUS VALIDATION (Remove "required")
  // ============================================
  
  // Campus checkboxes are optional - remove HTML5 validation
  document.querySelectorAll('input[name="campus"]').forEach(checkbox => {
    checkbox.removeAttribute('required');
  });
  
  // ============================================
  // FIX 2: FORM SUBMISSION WITH VALIDATION
  // ============================================
  
  applicationForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    console.log('🚀 Form submission started...');
    
    // Check required fields manually
    const position = document.getElementById('position').value;
    const subject = document.getElementById('subject').value;
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('email').value;
    const cvFile = document.getElementById('cvFile').files[0];
    
    // Validation
    if (!position) {
      alert('⚠️ Please select a position');
      document.getElementById('position').focus();
      return;
    }
    
    if (!subject) {
      alert('⚠️ Please enter subject/department');
      document.getElementById('subject').focus();
      return;
    }
    
    if (!fullName) {
      alert('⚠️ Please enter your full name');
      document.getElementById('fullName').focus();
      return;
    }
    
    if (!email) {
      alert('⚠️ Please enter your email');
      document.getElementById('email').focus();
      return;
    }
    
    if (!cvFile) {
      alert('⚠️ Please upload your CV/Resume');
      document.getElementById('cvFile').focus();
      return;
    }
    
    // Check file size (5MB)
    if (cvFile.size > 5 * 1024 * 1024) {
      alert('⚠️ CV file size should not exceed 5MB');
      return;
    }
    
    console.log('✅ All required fields validated');
    
    // Get campus selections (optional)
    const selectedCampuses = Array.from(document.querySelectorAll('input[name="campus"]:checked'))
      .map(cb => cb.value);
    
    // If no campus selected, set default
    const campuses = selectedCampuses.length > 0 ? selectedCampuses.join(', ') : 'Not specified';
    
    // ============================================
    // COLLECT FORM DATA
    // ============================================
    
    const formData = new FormData();
    
    // Position Details
    formData.append('position', position);
    formData.append('subject', subject);
    formData.append('campuses', campuses);
    
    // Personal Information
    formData.append('fullName', document.getElementById('fullName').value);
    formData.append('fatherName', document.getElementById('fatherName').value);
    formData.append('cnic', document.getElementById('cnic').value);
    formData.append('dob', document.getElementById('dob').value);
    formData.append('gender', document.getElementById('gender').value);
    formData.append('maritalStatus', document.getElementById('maritalStatus').value);
    formData.append('address', document.getElementById('address').value);
    
    // Contact Information
    formData.append('mobile', document.getElementById('mobile').value);
    formData.append('whatsapp', document.getElementById('whatsapp').value || '');
    formData.append('email', email);
    
    // Educational Qualifications
    formData.append('highestQualification', document.getElementById('highestQualification').value);
    formData.append('major', document.getElementById('major').value);
    formData.append('institution', document.getElementById('institution').value);
    formData.append('yearCompletion', document.getElementById('yearCompletion').value);
    formData.append('cgpa', document.getElementById('cgpa').value);
    
    // Professional Experience
    formData.append('experience', document.getElementById('experience').value);
    formData.append('previousInstitution', document.getElementById('previousInstitution').value || '');
    formData.append('designation', document.getElementById('designation').value || '');
    formData.append('responsibilities', document.getElementById('responsibilities').value || '');
    
    // CV File
    formData.append('cv', cvFile);
    
    // Cover Letter & Additional Info
    formData.append('coverLetter', document.getElementById('coverLetter').value || '');
    formData.append('source', document.getElementById('source').value || '');
    formData.append('salaryExpectation', document.getElementById('salaryExpectation').value || '');
    formData.append('availableFrom', document.getElementById('availableFrom').value || '');
    formData.append('comments', document.getElementById('comments').value || '');
    
    console.log('📦 Form data prepared');
    
    // Show loading
    const submitBtn = document.querySelector('.btn-submit');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '⏳ Submitting Application...';
    submitBtn.style.opacity = '0.6';
    
    try {
      // ============================================
      // SEND TO BACKEND
      // ============================================
      
      console.log('📤 Sending to server...');
      
      const response = await fetch('/api/careers/submit', {
        method: 'POST',
        body: formData
      });
      
      console.log('📥 Response received:', response.status);
      
      const result = await response.json();
      console.log('📊 Result:', result);
      
      if (result.success) {
        console.log('✅ Success! Application ID:', result.applicationId);
        
        // Update modal content
        document.querySelector('.modal-title').textContent = 'Application Submitted Successfully! 🎉';
        document.querySelector('.modal-text').innerHTML = `
          <strong>Your Application ID:</strong> 
          <span style="color: #006838; font-size: 20px; font-weight: bold;">${result.applicationId}</span>
          <br><br>
          <div style="background: #e8f5e9; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <strong>📧 Confirmation Email Sent</strong><br>
            <span style="font-size: 14px;">A confirmation email has been sent to your email address with application details.</span>
          </div>
          <strong>What's Next?</strong>
          <ul style="text-align: left; padding-left: 20px; margin-top: 10px;">
            <li>Our HR team will review your application within <strong>7-10 business days</strong></li>
            <li>You will be contacted via email/phone if shortlisted</li>
            <li>Check application status at: <a href="/result.html" style="color: #006838;">Result Page</a></li>
          </ul>
        `;
        
        // Show modal
        successModal.classList.add('active');
        
        // Reset form
        applicationForm.reset();
        document.getElementById('fileName').classList.remove('show');
        
        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
        
      } else {
        // Error from server
        console.error('❌ Server Error:', result.error);
        alert('❌ Submission Failed: ' + (result.error || 'Unknown error'));
      }
      
    } catch (error) {
      console.error('❌ Network Error:', error);
      alert('❌ Connection Error: Unable to submit application. Please check your internet connection.');
    } finally {
      // Remove loading state
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Submit Application';
      submitBtn.style.opacity = '1';
    }
  });
  
  // ============================================
  // FILE UPLOAD PREVIEW
  // ============================================
  
  const cvFileInput = document.getElementById('cvFile');
  const fileNameDisplay = document.getElementById('fileName');
  
  cvFileInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
      // Check file size
      if (file.size > 5 * 1024 * 1024) {
        alert('❌ File size should not exceed 5MB');
        cvFileInput.value = '';
        fileNameDisplay.classList.remove('show');
        return;
      }
      
      // Check file type
      const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(file.type)) {
        alert('❌ Only PDF, DOC, and DOCX files are allowed');
        cvFileInput.value = '';
        fileNameDisplay.classList.remove('show');
        return;
      }
      
      // Display file name
      fileNameDisplay.textContent = '📎 ' + file.name;
      fileNameDisplay.classList.add('show');
    }
  });
  
  // ============================================
  // MODAL CLOSE
  // ============================================
  
  window.closeModal = function() {
    successModal.classList.remove('active');
  };
  
  successModal.addEventListener('click', function(e) {
    if (e.target === successModal) {
      closeModal();
    }
  });
  
  console.log('✅ Career form validation loaded');
});