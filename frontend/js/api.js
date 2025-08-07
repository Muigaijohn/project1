// API Module for Crime Management System
class API {
    constructor() {
        this.baseURL = CONFIG.API_BASE_URL;
        this.token = UTILS.storage.get(CONFIG.STORAGE_KEYS.TOKEN);
    }

    // Helper method to get headers
    getHeaders(includeAuth = true) {
        const headers = {
            'Content-Type': 'application/json'
        };

        if (includeAuth && this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        return headers;
    }

    // Helper method to handle API responses
    async handleResponse(response) {
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || `HTTP error! status: ${response.status}`);
        }

        return data;
    }

    // Helper method to make API requests
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const config = {
            headers: this.getHeaders(options.auth !== false),
            ...options
        };

        try {
            const response = await fetch(url, config);
            return await this.handleResponse(response);
        } catch (error) {
            console.error(`API request failed: ${endpoint}`, error);
            throw error;
        }
    }

    // Set authentication token
    setToken(token) {
        this.token = token;
        UTILS.storage.set(CONFIG.STORAGE_KEYS.TOKEN, token);
    }

    // Clear authentication token
    clearToken() {
        this.token = null;
        UTILS.storage.remove(CONFIG.STORAGE_KEYS.TOKEN);
    }

    // Authentication Endpoints
    async login(credentials) {
        const data = await this.request('/auth/login', {
            method: 'POST',
            body: JSON.stringify(credentials),
            auth: false
        });

        if (data.token) {
            this.setToken(data.token);
        }

        return data;
    }

    async register(userData) {
        const data = await this.request('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData),
            auth: false
        });

        if (data.token) {
            this.setToken(data.token);
        }

        return data;
    }

    async getProfile() {
        return await this.request('/auth/profile');
    }

    async updateProfile(profileData) {
        return await this.request('/auth/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });
    }

    async changePassword(passwordData) {
        return await this.request('/auth/change-password', {
            method: 'PUT',
            body: JSON.stringify(passwordData)
        });
    }

    // Crime Incidents Endpoints
    async getCrimeIncidents(filters = {}) {
        const queryParams = new URLSearchParams();
        
        Object.keys(filters).forEach(key => {
            if (filters[key] !== null && filters[key] !== undefined && filters[key] !== '') {
                queryParams.append(key, filters[key]);
            }
        });

        const endpoint = `/crime/incidents${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        return await this.request(endpoint, { auth: false });
    }

    async getCrimeIncident(id) {
        return await this.request(`/crime/incidents/${id}`, { auth: false });
    }

    async createCrimeIncident(incidentData) {
        return await this.request('/crime/incidents', {
            method: 'POST',
            body: JSON.stringify(incidentData)
        });
    }

    async updateCrimeIncident(id, incidentData) {
        return await this.request(`/crime/incidents/${id}`, {
            method: 'PUT',
            body: JSON.stringify(incidentData)
        });
    }

    async deleteCrimeIncident(id) {
        return await this.request(`/crime/incidents/${id}`, {
            method: 'DELETE'
        });
    }

    async getCrimeStatistics(filters = {}) {
        const queryParams = new URLSearchParams();
        
        Object.keys(filters).forEach(key => {
            if (filters[key] !== null && filters[key] !== undefined && filters[key] !== '') {
                queryParams.append(key, filters[key]);
            }
        });

        const endpoint = `/crime/statistics${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        return await this.request(endpoint, { auth: false });
    }

    async getCrimeHotspots(filters = {}) {
        const queryParams = new URLSearchParams();
        
        Object.keys(filters).forEach(key => {
            if (filters[key] !== null && filters[key] !== undefined && filters[key] !== '') {
                queryParams.append(key, filters[key]);
            }
        });

        const endpoint = `/crime/hotspots${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        return await this.request(endpoint, { auth: false });
    }

    // Metadata Endpoints
    async getCrimeTypes() {
        return await this.request('/metadata/crime-types', { auth: false });
    }

    async getWards() {
        return await this.request('/metadata/wards', { auth: false });
    }

    async getWard(id) {
        return await this.request(`/metadata/wards/${id}`, { auth: false });
    }

    async getUsers(filters = {}) {
        const queryParams = new URLSearchParams();
        
        Object.keys(filters).forEach(key => {
            if (filters[key] !== null && filters[key] !== undefined && filters[key] !== '') {
                queryParams.append(key, filters[key]);
            }
        });

        const endpoint = `/metadata/users${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
        return await this.request(endpoint);
    }

    async getDashboardSummary() {
        return await this.request('/metadata/dashboard-summary');
    }

    // File Upload Endpoints (if implemented)
    async uploadFile(file, purpose = 'incident') {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('purpose', purpose);

        const headers = {};
        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(`${this.baseURL}/files/upload`, {
                method: 'POST',
                headers,
                body: formData
            });

            return await this.handleResponse(response);
        } catch (error) {
            console.error('File upload failed:', error);
            throw error;
        }
    }

    // Health Check
    async healthCheck() {
        try {
            const response = await fetch('/health');
            return await response.json();
        } catch (error) {
            console.error('Health check failed:', error);
            throw error;
        }
    }
}

// Error handling wrapper for API calls
class APIErrorHandler {
    static handle(error, context = '') {
        console.error(`API Error ${context}:`, error);

        let message = CONFIG.ERRORS.SERVER;

        if (error.message) {
            if (error.message.includes('401') || error.message.includes('Unauthorized')) {
                message = CONFIG.ERRORS.UNAUTHORIZED;
                // Optionally redirect to login
                if (window.authManager) {
                    window.authManager.logout();
                }
            } else if (error.message.includes('404') || error.message.includes('not found')) {
                message = CONFIG.ERRORS.NOT_FOUND;
            } else if (error.message.includes('400') || error.message.includes('validation')) {
                message = CONFIG.ERRORS.VALIDATION;
            } else if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                message = CONFIG.ERRORS.NETWORK;
            } else {
                message = error.message;
            }
        }

        UTILS.showNotification(message, 'danger');
        return message;
    }

    static async execute(apiCall, context = '') {
        try {
            UTILS.showLoading();
            const result = await apiCall();
            return result;
        } catch (error) {
            this.handle(error, context);
            throw error;
        } finally {
            UTILS.hideLoading();
        }
    }
}

// Create global API instance
window.api = new API();
window.APIErrorHandler = APIErrorHandler;