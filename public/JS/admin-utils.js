// ================================================
// SIDDEEQ PUBLIC SCHOOL - ADMIN UTILITIES
// Shared JavaScript Functions
// ================================================

const AdminUtils = {
  
  // ================================================
  // API CALLS
  // ================================================
  
  async apiCall(url, method = 'GET', data = null) {
    try {
      const options = {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      };
      
      if (data && method !== 'GET') {
        options.body = JSON.stringify(data);
      }
      
      const response = await fetch(url, options);
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Request failed');
      }
      
      return result;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  },
  
  // ================================================
  // CHECK AUTHENTICATION + PERMISSIONS
  // ================================================
  
  async checkAuth() {
    try {
      const result = await this.apiCall('/api/auth/check');
      
      if (!result.authenticated) {
        window.location.href = '/admin';
        return null;
      }

      // ✅ Current page check karo
      const pathParts = window.location.pathname.split('/');
      const currentPage = pathParts[pathParts.length - 1] || 'dashboard';
      const permissions = result.admin.permissions || ['dashboard'];

      // ✅ Agar permission nahi hai to login page par bhejo
      if (currentPage !== 'dashboard' && !permissions.includes(currentPage)) {
        window.location.href = '/admin';
        return null;
      }

      // ✅ Sidebar update karo - sirf allowed menu dikhao
      this.updateSidebar(permissions);
      
      return result.admin;
    } catch (error) {
      window.location.href = '/admin';
      return null;
    }
  },

  // ================================================
  // SIDEBAR - Sirf allowed pages dikhao
  // ================================================

  updateSidebar(permissions) {
    const menuMap = {
      'admission':   'a[href="/admin/admission"]',
      'hiring':      'a[href="/admin/hiring"]',
      'alumni':      'a[href="/admin/alumni"]',
      'super-admin': 'a[href="/admin/super-admin"]',
    };

    Object.entries(menuMap).forEach(([module, selector]) => {
      const el = document.querySelector(selector);
      if (el) {
        el.style.display = permissions.includes(module) ? '' : 'none';
      }
    });
  },
  
  // ================================================
  // LOGOUT
  // ================================================
  
  async logout() {
    try {
      await this.apiCall('/api/auth/logout', 'POST');
      window.location.href = '/admin';
    } catch (error) {
      this.showAlert('Logout failed. Please try again.', 'error');
    }
  },
  
  // ================================================
  // ALERT MESSAGES
  // ================================================
  
  showAlert(message, type = 'info') {
    // Remove existing alerts
    const existing = document.querySelector('.floating-alert');
    if (existing) existing.remove();
    
    const alert = document.createElement('div');
    alert.className = `floating-alert alert-${type}`;
    alert.innerHTML = `
      <span>${message}</span>
      <button onclick="this.parentElement.remove()">×</button>
    `;
    
    // Add styles if not already added
    if (!document.getElementById('floating-alert-styles')) {
      const style = document.createElement('style');
      style.id = 'floating-alert-styles';
      style.textContent = `
        .floating-alert {
          position: fixed;
          top: 20px;
          right: 20px;
          padding: 15px 20px;
          border-radius: 10px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
          z-index: 10000;
          display: flex;
          align-items: center;
          gap: 15px;
          animation: slideInRight 0.3s ease;
          max-width: 400px;
        }
        
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(50px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        
        .floating-alert button {
          background: none;
          border: none;
          font-size: 24px;
          cursor: pointer;
          opacity: 0.7;
          padding: 0;
          width: 30px;
          height: 30px;
        }
        
        .floating-alert button:hover { opacity: 1; }
        
        .alert-success { background: #d4edda; border: 2px solid #28a745; color: #155724; }
        .alert-error   { background: #f8d7da; border: 2px solid #dc3545; color: #721c24; }
        .alert-warning { background: #fff3cd; border: 2px solid #ffc107; color: #856404; }
        .alert-info    { background: #d1ecf1; border: 2px solid #17a2b8; color: #0c5460; }
      `;
      document.head.appendChild(style);
    }
    
    document.body.appendChild(alert);
    
    setTimeout(() => {
      if (alert.parentElement) alert.remove();
    }, 5000);
  },
  
  // ================================================
  // CONFIRM DIALOG
  // ================================================
  
  async confirm(message, title = 'Confirm Action') {
    return new Promise((resolve) => {
      const modal = document.createElement('div');
      modal.className = 'modal active';
      modal.innerHTML = `
        <div class="modal-content" style="max-width: 500px;">
          <div class="modal-header">
            <h2>${title}</h2>
          </div>
          <div class="modal-body">
            <p style="font-size: 16px; line-height: 1.6;">${message}</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
            <button class="btn btn-danger" id="confirmBtn">Confirm</button>
          </div>
        </div>
      `;
      
      document.body.appendChild(modal);
      
      modal.querySelector('#confirmBtn').addEventListener('click', () => {
        modal.remove();
        resolve(true);
      });
      
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.remove();
          resolve(false);
        }
      });
    });
  },
  
  // ================================================
  // LOADING OVERLAY
  // ================================================
  
  showLoading() {
    let overlay = document.getElementById('loadingOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'loadingOverlay';
      overlay.className = 'loading-overlay';
      overlay.innerHTML = '<div class="loader"></div>';
      document.body.appendChild(overlay);
    }
    overlay.classList.add('active');
  },
  
  hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.classList.remove('active');
  },
  
  // ================================================
  // FORMAT DATE
  // ================================================
  
  formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  },
  
  formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  },
  
  // ================================================
  // EXCEL EXPORT
  // ================================================
  
  async exportToExcel(endpoint, filename) {
    try {
      this.showLoading();
      
      const response = await fetch(endpoint, { credentials: 'include' });
      if (!response.ok) throw new Error('Export failed');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `export_${Date.now()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
      
      this.hideLoading();
      this.showAlert('Excel file downloaded successfully!', 'success');
    } catch (error) {
      this.hideLoading();
      this.showAlert('Failed to export Excel file.', 'error');
      console.error('Export error:', error);
    }
  },
  
  // ================================================
  // FILE DOWNLOAD
  // ================================================
  
  async downloadFile(url, filename) {
    try {
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) throw new Error('Download failed');
      
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = filename || 'download';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      a.remove();
      
      this.showAlert('File downloaded successfully!', 'success');
    } catch (error) {
      this.showAlert('Failed to download file.', 'error');
      console.error('Download error:', error);
    }
  },
  
  // ================================================
  // PAGINATION
  // ================================================
  
  createPagination(container, currentPage, totalPages, onPageChange) {
    container.innerHTML = '';
    
    const prev = document.createElement('button');
    prev.className = 'page-btn';
    prev.textContent = '← Previous';
    prev.disabled = currentPage === 1;
    prev.onclick = () => onPageChange(currentPage - 1);
    container.appendChild(prev);
    
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, currentPage + 2);
    
    if (startPage > 1) {
      const first = document.createElement('button');
      first.className = 'page-btn';
      first.textContent = '1';
      first.onclick = () => onPageChange(1);
      container.appendChild(first);
      
      if (startPage > 2) {
        const dots = document.createElement('span');
        dots.textContent = '...';
        dots.style.padding = '0 10px';
        container.appendChild(dots);
      }
    }
    
    for (let i = startPage; i <= endPage; i++) {
      const btn = document.createElement('button');
      btn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
      btn.textContent = i;
      btn.onclick = () => onPageChange(i);
      container.appendChild(btn);
    }
    
    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        const dots = document.createElement('span');
        dots.textContent = '...';
        dots.style.padding = '0 10px';
        container.appendChild(dots);
      }
      
      const last = document.createElement('button');
      last.className = 'page-btn';
      last.textContent = totalPages;
      last.onclick = () => onPageChange(totalPages);
      container.appendChild(last);
    }
    
    const next = document.createElement('button');
    next.className = 'page-btn';
    next.textContent = 'Next →';
    next.disabled = currentPage === totalPages;
    next.onclick = () => onPageChange(currentPage + 1);
    container.appendChild(next);
    
    const info = document.createElement('span');
    info.className = 'page-info';
    info.textContent = `Page ${currentPage} of ${totalPages}`;
    container.appendChild(info);
  },
  
  // ================================================
  // MOBILE SIDEBAR TOGGLE
  // ================================================
  
  initSidebarToggle() {
    const toggle = document.querySelector('.sidebar-toggle');
    const sidebar = document.querySelector('.sidebar');
    
    if (toggle && sidebar) {
      toggle.addEventListener('click', () => {
        sidebar.classList.toggle('active');
      });
      
      document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) {
          if (!sidebar.contains(e.target) && !toggle.contains(e.target)) {
            sidebar.classList.remove('active');
          }
        }
      });
    }
  },
  
  // ================================================
  // DEBOUNCE (for search)
  // ================================================
  
  debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }
};

// Initialize sidebar toggle on page load
document.addEventListener('DOMContentLoaded', () => {
  AdminUtils.initSidebarToggle();
});