// Main Application Controller
class App {
    constructor() {
        this.currentSection = 'map';
        this.managers = {};
        
        this.initialize();
    }

    // Initialize application
    async initialize() {
        try {
            // Initialize navigation
            this.initializeNavigation();
            
            // Wait for DOM to be fully loaded
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.initializeManagers());
            } else {
                this.initializeManagers();
            }

            console.log('🚀 Embakasi West Crime Management System initialized');
            
        } catch (error) {
            console.error('Failed to initialize application:', error);
            UTILS.showNotification('Failed to initialize application', 'danger');
        }
    }

    // Initialize navigation
    initializeNavigation() {
        // Navigation links
        document.querySelectorAll('[data-section]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const section = e.target.closest('[data-section]').dataset.section;
                this.navigateToSection(section);
            });
        });

        // Set initial section
        this.navigateToSection(this.currentSection);
    }

    // Initialize managers
    async initializeManagers() {
        try {
            // Initialize managers based on available elements
            if (document.getElementById('map')) {
                console.log('Initializing Map Manager...');
                // MapManager is already initialized in map.js
                this.managers.map = window.mapManager;
            }

            if (document.getElementById('dashboard-section')) {
                console.log('Initializing Dashboard Manager...');
                // DashboardManager is already initialized in dashboard.js
                this.managers.dashboard = window.dashboardManager;
            }

            if (document.getElementById('reports-section')) {
                console.log('Initializing Reports Manager...');
                // ReportsManager is already initialized in reports.js
                this.managers.reports = window.reportsManager;
            }

            // Initialize authentication manager
            if (window.authManager) {
                console.log('Authentication Manager ready');
                this.managers.auth = window.authManager;
            }

            // Load initial data for current section
            await this.loadSectionData(this.currentSection);

        } catch (error) {
            console.error('Failed to initialize managers:', error);
        }
    }

    // Navigate to section
    async navigateToSection(sectionName) {
        try {
            // Update navigation active state
            this.updateNavigationState(sectionName);
            
            // Show/hide sections
            this.showSection(sectionName);
            
            // Load section data
            await this.loadSectionData(sectionName);
            
            this.currentSection = sectionName;
            
            // Update URL without page reload (optional)
            if (history.pushState) {
                history.pushState(null, null, `#${sectionName}`);
            }

        } catch (error) {
            console.error(`Failed to navigate to section: ${sectionName}`, error);
        }
    }

    // Update navigation active state
    updateNavigationState(activeSection) {
        document.querySelectorAll('[data-section]').forEach(link => {
            const section = link.dataset.section;
            if (section === activeSection) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    // Show specific section
    showSection(sectionName) {
        // Hide all sections
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(`${sectionName}-section`);
        if (targetSection) {
            targetSection.classList.add('active');
        }
    }

    // Load section-specific data
    async loadSectionData(sectionName) {
        try {
            switch (sectionName) {
                case 'map':
                    if (this.managers.map) {
                        // Map data is loaded automatically
                    }
                    break;

                case 'dashboard':
                    if (this.managers.dashboard) {
                        await this.managers.dashboard.initialize();
                    }
                    break;

                case 'reports':
                    if (this.managers.reports) {
                        await this.managers.reports.initialize();
                    }
                    break;

                case 'admin':
                    if (window.authManager?.isAdmin()) {
                        await this.loadAdminData();
                    }
                    break;

                default:
                    console.log(`No specific loader for section: ${sectionName}`);
            }
        } catch (error) {
            console.error(`Failed to load data for section: ${sectionName}`, error);
        }
    }

    // Load admin section data
    async loadAdminData() {
        try {
            if (!window.authManager?.isAdmin()) {
                this.showAdminAccessDenied();
                return;
            }

            // Load admin dashboard content
            const adminContent = document.getElementById('admin-content');
            if (!adminContent) return;

            adminContent.innerHTML = `
                <div class="row mb-4">
                    <div class="col-md-6 mb-3">
                        <div class="card">
                            <div class="card-header">
                                <h6 class="mb-0"><i class="fas fa-users me-2"></i>User Management</h6>
                            </div>
                            <div class="card-body">
                                <p class="text-muted">Manage system users and their roles</p>
                                <button class="btn btn-primary btn-sm" onclick="app.showUserManagement()">
                                    <i class="fas fa-users me-1"></i>Manage Users
                                </button>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <div class="card">
                            <div class="card-header">
                                <h6 class="mb-0"><i class="fas fa-cog me-2"></i>System Configuration</h6>
                            </div>
                            <div class="card-body">
                                <p class="text-muted">Configure system settings and parameters</p>
                                <button class="btn btn-secondary btn-sm" onclick="app.showSystemConfig()">
                                    <i class="fas fa-cog me-1"></i>Settings
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-md-6 mb-3">
                        <div class="card">
                            <div class="card-header">
                                <h6 class="mb-0"><i class="fas fa-upload me-2"></i>Data Import/Export</h6>
                            </div>
                            <div class="card-body">
                                <p class="text-muted">Import/export crime data and shapefiles</p>
                                <div class="btn-group" role="group">
                                    <button class="btn btn-success btn-sm" onclick="app.showDataImport()">
                                        <i class="fas fa-upload me-1"></i>Import
                                    </button>
                                    <button class="btn btn-info btn-sm" onclick="app.showDataExport()">
                                        <i class="fas fa-download me-1"></i>Export
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-6 mb-3">
                        <div class="card">
                            <div class="card-header">
                                <h6 class="mb-0"><i class="fas fa-chart-bar me-2"></i>System Analytics</h6>
                            </div>
                            <div class="card-body">
                                <p class="text-muted">View system usage and performance metrics</p>
                                <button class="btn btn-warning btn-sm" onclick="app.showSystemAnalytics()">
                                    <i class="fas fa-chart-bar me-1"></i>View Analytics
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

        } catch (error) {
            console.error('Failed to load admin data:', error);
            UTILS.showNotification('Failed to load admin dashboard', 'danger');
        }
    }

    // Show admin access denied message
    showAdminAccessDenied() {
        const adminContent = document.getElementById('admin-content');
        if (!adminContent) return;

        adminContent.innerHTML = `
            <div class="text-center py-5">
                <i class="fas fa-lock fa-3x text-muted mb-3"></i>
                <h5 class="text-muted">Admin access required</h5>
                <p class="text-muted">Please log in with administrator privileges to access this section.</p>
            </div>
        `;
    }

    // Admin functionality placeholders
    showUserManagement() {
        UTILS.showNotification('User management interface coming soon!', 'info');
    }

    showSystemConfig() {
        UTILS.showNotification('System configuration interface coming soon!', 'info');
    }

    showDataImport() {
        UTILS.showNotification('Data import functionality coming soon!', 'info');
    }

    showDataExport() {
        if (this.managers.reports) {
            this.managers.reports.exportReports();
        } else {
            UTILS.showNotification('Export functionality not available', 'warning');
        }
    }

    showSystemAnalytics() {
        UTILS.showNotification('System analytics interface coming soon!', 'info');
    }

    // Refresh current section data
    async refresh() {
        try {
            switch (this.currentSection) {
                case 'map':
                    if (this.managers.map) {
                        await this.managers.map.refresh();
                    }
                    break;

                case 'dashboard':
                    if (this.managers.dashboard) {
                        await this.managers.dashboard.refresh();
                    }
                    break;

                case 'reports':
                    if (this.managers.reports) {
                        await this.managers.reports.refresh();
                    }
                    break;

                case 'admin':
                    await this.loadAdminData();
                    break;
            }
        } catch (error) {
            console.error('Failed to refresh section data:', error);
        }
    }

    // Handle browser back/forward navigation
    handlePopState() {
        const hash = window.location.hash.substring(1);
        if (hash && ['map', 'dashboard', 'reports', 'admin'].includes(hash)) {
            this.navigateToSection(hash);
        }
    }

    // Global error handler
    handleGlobalError(error, context = '') {
        console.error(`Global error ${context}:`, error);
        
        // Don't show notifications for network errors if offline
        if (!navigator.onLine && error.message?.includes('fetch')) {
            console.log('Application is offline');
            return;
        }

        UTILS.showNotification(
            `An error occurred${context ? ` while ${context}` : ''}. Please try again.`,
            'danger'
        );
    }

    // Check application health
    async checkHealth() {
        try {
            const health = await api.healthCheck();
            console.log('Application health:', health);
            return health.status === 'OK';
        } catch (error) {
            console.error('Health check failed:', error);
            return false;
        }
    }

    // Initialize offline support
    initializeOfflineSupport() {
        // Service worker registration (if available)
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('Service Worker registered:', registration);
                })
                .catch(error => {
                    console.log('Service Worker registration failed:', error);
                });
        }

        // Online/offline event listeners
        window.addEventListener('online', () => {
            UTILS.showNotification('Connection restored', 'success');
            this.refresh();
        });

        window.addEventListener('offline', () => {
            UTILS.showNotification('You are now offline. Some features may not be available.', 'warning');
        });
    }

    // Get current application state
    getState() {
        return {
            currentSection: this.currentSection,
            isAuthenticated: window.authManager?.isAuthenticated || false,
            userRole: window.authManager?.getUserRole() || 'public',
            online: navigator.onLine
        };
    }
}

// Global error handler
window.addEventListener('error', (event) => {
    if (window.app) {
        window.app.handleGlobalError(event.error, 'in global error handler');
    }
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
    if (window.app) {
        window.app.handleGlobalError(event.reason, 'in promise rejection');
    }
    event.preventDefault();
});

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
    
    // Handle browser navigation
    window.addEventListener('popstate', () => {
        if (window.app) {
            window.app.handlePopState();
        }
    });
    
    // Initialize offline support
    if (window.app) {
        window.app.initializeOfflineSupport();
    }
});

// Make app globally available for console debugging
window.addEventListener('load', () => {
    console.log('🗺️  Embakasi West Crime Management System ready!');
    console.log('📊 Available managers:', Object.keys(window.app?.managers || {}));
    console.log('🔒 Authentication status:', window.authManager?.isAuthenticated || false);
    console.log('👤 User role:', window.authManager?.getUserRole() || 'public');
});