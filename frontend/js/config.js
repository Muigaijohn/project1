// Application Configuration
const CONFIG = {
    // API Configuration
    API_BASE_URL: window.location.origin + '/api',
    
    // Map Configuration
    MAP: {
        DEFAULT_CENTER: [-1.3167, 36.8833], // Embakasi West coordinates
        DEFAULT_ZOOM: 12,
        MIN_ZOOM: 10,
        MAX_ZOOM: 18,
        TILE_LAYER: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        ATTRIBUTION: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    },
    
    // Crime Severity Configuration
    SEVERITY: {
        1: { label: 'Low', color: '#28a745', size: 8 },
        2: { label: 'Minor', color: '#17a2b8', size: 10 },
        3: { label: 'Moderate', color: '#ffc107', size: 12 },
        4: { label: 'High', color: '#fd7e14', size: 14 },
        5: { label: 'Critical', color: '#dc3545', size: 16 }
    },
    
    // Hotspot Configuration
    HOTSPOTS: {
        1: { color: 'rgba(255, 255, 0, 0.6)', radius: 100 },
        2: { color: 'rgba(255, 165, 0, 0.6)', radius: 150 },
        3: { color: 'rgba(255, 140, 0, 0.6)', radius: 200 },
        4: { color: 'rgba(255, 69, 0, 0.6)', radius: 250 },
        5: { color: 'rgba(220, 20, 60, 0.6)', radius: 300 }
    },
    
    // Status Configuration
    STATUS: {
        reported: { label: 'Reported', color: '#0d6efd', icon: 'fas fa-exclamation-circle' },
        investigating: { label: 'Investigating', color: '#ffc107', icon: 'fas fa-search' },
        solved: { label: 'Solved', color: '#198754', icon: 'fas fa-check-circle' },
        closed: { label: 'Closed', color: '#6c757d', icon: 'fas fa-times-circle' }
    },
    
    // User Roles
    ROLES: {
        admin: { label: 'Administrator', permissions: ['create', 'read', 'update', 'delete', 'admin'] },
        police: { label: 'Police Officer', permissions: ['create', 'read', 'update'] },
        public: { label: 'Public User', permissions: ['create', 'read'] }
    },
    
    // Pagination
    PAGINATION: {
        DEFAULT_LIMIT: 20,
        MAX_LIMIT: 100
    },
    
    // Date Formats
    DATE_FORMATS: {
        DISPLAY: 'MMM DD, YYYY HH:mm',
        API: 'YYYY-MM-DD HH:mm:ss',
        DATE_ONLY: 'YYYY-MM-DD'
    },
    
    // Local Storage Keys
    STORAGE_KEYS: {
        TOKEN: 'crime_app_token',
        USER: 'crime_app_user',
        FILTERS: 'crime_app_filters',
        MAP_STATE: 'crime_app_map_state'
    },
    
    // Error Messages
    ERRORS: {
        NETWORK: 'Network error. Please check your connection and try again.',
        UNAUTHORIZED: 'You are not authorized to perform this action.',
        NOT_FOUND: 'The requested resource was not found.',
        SERVER: 'Server error. Please try again later.',
        VALIDATION: 'Please check your input and try again.'
    },
    
    // Success Messages
    SUCCESS: {
        LOGIN: 'Successfully logged in!',
        LOGOUT: 'Successfully logged out!',
        REGISTER: 'Account created successfully!',
        INCIDENT_CREATED: 'Crime incident reported successfully!',
        INCIDENT_UPDATED: 'Crime incident updated successfully!',
        INCIDENT_DELETED: 'Crime incident deleted successfully!'
    }
};

// Utility Functions
const UTILS = {
    // Format date for display
    formatDate: (date, format = CONFIG.DATE_FORMATS.DISPLAY) => {
        if (!date) return 'N/A';
        const d = new Date(date);
        if (isNaN(d.getTime())) return 'Invalid Date';
        
        const options = {
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        };
        
        return d.toLocaleDateString('en-US', options);
    },
    
    // Format coordinates for display
    formatCoordinates: (lat, lng, precision = 4) => {
        if (!lat || !lng) return 'N/A';
        return `${parseFloat(lat).toFixed(precision)}, ${parseFloat(lng).toFixed(precision)}`;
    },
    
    // Get severity configuration
    getSeverityConfig: (level) => {
        return CONFIG.SEVERITY[level] || CONFIG.SEVERITY[3];
    },
    
    // Get status configuration
    getStatusConfig: (status) => {
        return CONFIG.STATUS[status] || CONFIG.STATUS.reported;
    },
    
    // Get user role configuration
    getRoleConfig: (role) => {
        return CONFIG.ROLES[role] || CONFIG.ROLES.public;
    },
    
    // Check if user has permission
    hasPermission: (userRole, permission) => {
        const roleConfig = UTILS.getRoleConfig(userRole);
        return roleConfig.permissions.includes(permission);
    },
    
    // Validate coordinates
    isValidCoordinate: (lat, lng) => {
        const latitude = parseFloat(lat);
        const longitude = parseFloat(lng);
        
        return !isNaN(latitude) && !isNaN(longitude) &&
               latitude >= -90 && latitude <= 90 &&
               longitude >= -180 && longitude <= 180;
    },
    
    // Generate incident number
    generateIncidentNumber: () => {
        const year = new Date().getFullYear();
        const timestamp = Date.now().toString().slice(-6);
        return `EW${year}${timestamp}`;
    },
    
    // Debounce function
    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    // Show notification
    showNotification: (message, type = 'info') => {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
        notification.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
        notification.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        document.body.appendChild(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
    },
    
    // Show loading spinner
    showLoading: () => {
        document.getElementById('loading-spinner').style.display = 'block';
    },
    
    // Hide loading spinner
    hideLoading: () => {
        document.getElementById('loading-spinner').style.display = 'none';
    },
    
    // Local storage helpers
    storage: {
        set: (key, value) => {
            try {
                localStorage.setItem(key, JSON.stringify(value));
            } catch (e) {
                console.error('Error saving to localStorage:', e);
            }
        },
        
        get: (key) => {
            try {
                const item = localStorage.getItem(key);
                return item ? JSON.parse(item) : null;
            } catch (e) {
                console.error('Error reading from localStorage:', e);
                return null;
            }
        },
        
        remove: (key) => {
            try {
                localStorage.removeItem(key);
            } catch (e) {
                console.error('Error removing from localStorage:', e);
            }
        },
        
        clear: () => {
            try {
                localStorage.clear();
            } catch (e) {
                console.error('Error clearing localStorage:', e);
            }
        }
    }
};

// Make CONFIG and UTILS globally available
window.CONFIG = CONFIG;
window.UTILS = UTILS;