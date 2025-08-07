// Authentication Manager
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.isAuthenticated = false;
        this.token = null;
        
        // Load user data from storage on initialization
        this.loadUserFromStorage();
        
        // Bind event handlers
        this.bindEvents();
    }

    // Load user data from local storage
    loadUserFromStorage() {
        this.token = UTILS.storage.get(CONFIG.STORAGE_KEYS.TOKEN);
        this.currentUser = UTILS.storage.get(CONFIG.STORAGE_KEYS.USER);
        
        if (this.token && this.currentUser) {
            this.isAuthenticated = true;
            api.setToken(this.token);
            this.updateUI();
        }
    }

    // Save user data to local storage
    saveUserToStorage() {
        UTILS.storage.set(CONFIG.STORAGE_KEYS.TOKEN, this.token);
        UTILS.storage.set(CONFIG.STORAGE_KEYS.USER, this.currentUser);
    }

    // Clear user data from storage
    clearUserFromStorage() {
        UTILS.storage.remove(CONFIG.STORAGE_KEYS.TOKEN);
        UTILS.storage.remove(CONFIG.STORAGE_KEYS.USER);
    }

    // Bind authentication form events
    bindEvents() {
        // Login form
        const loginForm = document.getElementById('login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        // Register form
        const registerForm = document.getElementById('register-form');
        if (registerForm) {
            registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        }

        // Login button
        const loginBtn = document.getElementById('login-btn');
        if (loginBtn) {
            loginBtn.addEventListener('click', () => this.showLoginModal());
        }

        // Register button
        const registerBtn = document.getElementById('register-btn');
        if (registerBtn) {
            registerBtn.addEventListener('click', () => this.showRegisterModal());
        }

        // Logout button
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }

        // Profile button
        const profileBtn = document.getElementById('profile-btn');
        if (profileBtn) {
            profileBtn.addEventListener('click', () => this.showProfile());
        }
    }

    // Handle login form submission
    async handleLogin(event) {
        event.preventDefault();
        
        const username = document.getElementById('login-username').value.trim();
        const password = document.getElementById('login-password').value;

        if (!username || !password) {
            UTILS.showNotification('Please enter both username and password', 'warning');
            return;
        }

        try {
            const response = await APIErrorHandler.execute(
                () => api.login({ username, password }),
                'login'
            );

            this.handleLoginSuccess(response);
            
        } catch (error) {
            // Error is already handled by APIErrorHandler
            console.error('Login failed:', error);
        }
    }

    // Handle register form submission
    async handleRegister(event) {
        event.preventDefault();
        
        const formData = {
            firstName: document.getElementById('register-firstName').value.trim(),
            lastName: document.getElementById('register-lastName').value.trim(),
            username: document.getElementById('register-username').value.trim(),
            email: document.getElementById('register-email').value.trim(),
            phone: document.getElementById('register-phone').value.trim(),
            password: document.getElementById('register-password').value,
            confirmPassword: document.getElementById('register-confirmPassword').value
        };

        // Validation
        if (!formData.firstName || !formData.lastName || !formData.username || 
            !formData.email || !formData.password) {
            UTILS.showNotification('Please fill in all required fields', 'warning');
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            UTILS.showNotification('Passwords do not match', 'warning');
            return;
        }

        if (formData.password.length < 6) {
            UTILS.showNotification('Password must be at least 6 characters long', 'warning');
            return;
        }

        // Remove confirmPassword before sending
        delete formData.confirmPassword;

        try {
            const response = await APIErrorHandler.execute(
                () => api.register(formData),
                'registration'
            );

            this.handleLoginSuccess(response);
            
        } catch (error) {
            // Error is already handled by APIErrorHandler
            console.error('Registration failed:', error);
        }
    }

    // Handle successful login/registration
    handleLoginSuccess(response) {
        this.currentUser = response.user;
        this.token = response.token;
        this.isAuthenticated = true;

        // Save to storage
        this.saveUserToStorage();

        // Update UI
        this.updateUI();

        // Close modals
        this.closeAuthModals();

        // Show success message
        UTILS.showNotification(
            response.message || CONFIG.SUCCESS.LOGIN, 
            'success'
        );

        // Refresh current page content if needed
        if (window.app && window.app.refresh) {
            window.app.refresh();
        }
    }

    // Logout user
    logout() {
        this.currentUser = null;
        this.token = null;
        this.isAuthenticated = false;

        // Clear storage
        this.clearUserFromStorage();

        // Clear API token
        api.clearToken();

        // Update UI
        this.updateUI();

        // Show success message
        UTILS.showNotification(CONFIG.SUCCESS.LOGOUT, 'success');

        // Refresh current page content
        if (window.app && window.app.refresh) {
            window.app.refresh();
        }
    }

    // Update UI based on authentication state
    updateUI() {
        const authSection = document.getElementById('auth-section');
        const userMenu = document.getElementById('user-menu');
        const usernameDisplay = document.getElementById('username-display');
        const adminOnlyElements = document.querySelectorAll('.admin-only');
        const authRequiredElements = document.querySelectorAll('.auth-required');

        if (this.isAuthenticated && this.currentUser) {
            // Show user menu, hide auth buttons
            if (authSection) authSection.style.display = 'none';
            if (userMenu) userMenu.style.display = 'block';
            if (usernameDisplay) {
                usernameDisplay.textContent = this.currentUser.firstName 
                    ? `${this.currentUser.firstName} ${this.currentUser.lastName}`
                    : this.currentUser.username;
            }

            // Show/hide admin elements
            adminOnlyElements.forEach(element => {
                element.style.display = this.currentUser.role === 'admin' ? 'block' : 'none';
            });

            // Enable auth-required elements
            authRequiredElements.forEach(element => {
                element.disabled = false;
                element.classList.remove('disabled');
            });

        } else {
            // Show auth buttons, hide user menu
            if (authSection) authSection.style.display = 'block';
            if (userMenu) userMenu.style.display = 'none';

            // Hide admin elements
            adminOnlyElements.forEach(element => {
                element.style.display = 'none';
            });

            // Disable auth-required elements
            authRequiredElements.forEach(element => {
                element.disabled = true;
                element.classList.add('disabled');
            });
        }
    }

    // Show login modal
    showLoginModal() {
        const loginModal = new bootstrap.Modal(document.getElementById('loginModal'));
        loginModal.show();
        
        // Clear form
        document.getElementById('login-form').reset();
    }

    // Show register modal
    showRegisterModal() {
        const registerModal = new bootstrap.Modal(document.getElementById('registerModal'));
        registerModal.show();
        
        // Clear form
        document.getElementById('register-form').reset();
    }

    // Close authentication modals
    closeAuthModals() {
        const loginModal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
        const registerModal = bootstrap.Modal.getInstance(document.getElementById('registerModal'));
        
        if (loginModal) loginModal.hide();
        if (registerModal) registerModal.hide();
    }

    // Show user profile (placeholder)
    showProfile() {
        UTILS.showNotification('Profile management coming soon!', 'info');
    }

    // Check if user has permission
    hasPermission(permission) {
        if (!this.isAuthenticated || !this.currentUser) return false;
        return UTILS.hasPermission(this.currentUser.role, permission);
    }

    // Check if user is admin
    isAdmin() {
        return this.isAuthenticated && this.currentUser && this.currentUser.role === 'admin';
    }

    // Check if user is police or admin
    isPoliceOrAdmin() {
        return this.isAuthenticated && this.currentUser && 
               (this.currentUser.role === 'police' || this.currentUser.role === 'admin');
    }

    // Get user role
    getUserRole() {
        return this.currentUser ? this.currentUser.role : 'public';
    }

    // Get user info
    getUserInfo() {
        return this.currentUser;
    }

    // Refresh user data from server
    async refreshUserData() {
        if (!this.isAuthenticated) return;

        try {
            const response = await api.getProfile();
            this.currentUser = response.user;
            this.saveUserToStorage();
            this.updateUI();
        } catch (error) {
            console.error('Failed to refresh user data:', error);
            // If token is invalid, logout
            if (error.message && error.message.includes('401')) {
                this.logout();
            }
        }
    }

    // Check token validity
    async checkTokenValidity() {
        if (!this.token) return false;

        try {
            await api.getProfile();
            return true;
        } catch (error) {
            // Token is invalid
            this.logout();
            return false;
        }
    }
}

// Initialize authentication manager
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthManager();
    
    // Check token validity periodically (every 30 minutes)
    setInterval(() => {
        if (window.authManager.isAuthenticated) {
            window.authManager.checkTokenValidity();
        }
    }, 30 * 60 * 1000);
});