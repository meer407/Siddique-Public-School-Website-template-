// ================================================
// ADMISSION FORM - BACKEND INTEGRATION (COMPLETE)
// File: public/js/admission-form-integration.js
// With Year-Based Sequential ID Support
// ================================================

console.log('🔄 Loading Admission Form Backend Integration...');

// Override the saveRegistration function to send to backend
window.saveRegistration = async function(formData) {
  try {
    console.log('📤 Sending admission to backend...', formData);
    
    // Show loading
    document.body.style.cursor = 'wait';
    const submitBtn = document.querySelector('.btn-submit');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = '⏳ Submitting...';
    }
    
    // Send to backend API
    const response = await fetch('http://localhost:3000/api/admission', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(formData)
    });
    
    const result = await response.json();
    console.log('📥 Backend response:', result);
    
    // Reset UI
    document.body.style.cursor = 'default';
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Registration';
    }
    
    if (!response.ok) {
      throw new Error(result.error || 'Failed to submit');
    }
    
    if (result.success) {
      console.log('✅ Registration saved to database!');
      console.log('📋 Registration ID:', result.registrationId);
      
      // ================================================
      // Use Registration ID from backend (SPS-2027-001)
      // ================================================
      if (result.registrationId) {
        formData.registrationId = result.registrationId;
        console.log('✅ Using backend-generated ID:', result.registrationId);
      }
      
      // Also save to localStorage as backup
      saveRegistrationLocal(formData);
      
      return formData;
    } else {
      throw new Error(result.error || 'Submission failed');
    }
    
  } catch (error) {
    document.body.style.cursor = 'default';
    const submitBtn = document.querySelector('.btn-submit');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Registration';
    }
    
    console.error('❌ Submission Error:', error);
    
    // Fallback: Save to localStorage with temporary ID
    const year = new Date().getFullYear();
    formData.registrationId = `SPS-${year}-TEMP-${Date.now()}`;
    
    alert(`⚠️ Warning: Could not save to server.\n\nError: ${error.message}\n\nYour data has been saved locally as backup.\nPlease contact the admin.`);
    
    saveRegistrationLocal(formData);
    
    return formData;
  }
};

// Local storage backup function
function saveRegistrationLocal(formData) {
  try {
    const registrations = JSON.parse(localStorage.getItem('registrations') || '{}');
    registrations[formData.cnic] = formData;
    localStorage.setItem('registrations', JSON.stringify(registrations));
    console.log('💾 Saved to localStorage as backup');
  } catch (e) {
    console.error('❌ localStorage save failed:', e);
  }
}

// Helper: Get registration by CNIC from localStorage
window.getRegistrationByCNIC = function(cnic) {
  try {
    const registrations = JSON.parse(localStorage.getItem('registrations') || '{}');
    return registrations[cnic] || null;
  } catch (e) {
    console.error('❌ localStorage read failed:', e);
    return null;
  }
};

// Helper: Get all local registrations
window.getAllLocalRegistrations = function() {
  try {
    const registrations = JSON.parse(localStorage.getItem('registrations') || '{}');
    return Object.values(registrations);
  } catch (e) {
    console.error('❌ localStorage read failed:', e);
    return [];
  }
};

console.log('✅ Admission Form Backend Integration Loaded');
console.log('📋 Available functions:');
console.log('   - saveRegistration(formData)');
console.log('   - getRegistrationByCNIC(cnic)');
console.log('   - getAllLocalRegistrations()');