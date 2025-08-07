// Reports Manager for Crime Incidents
class ReportsManager {
    constructor() {
        this.currentPage = 1;
        this.itemsPerPage = CONFIG.PAGINATION.DEFAULT_LIMIT;
        this.totalItems = 0;
        this.currentIncidents = [];
        this.currentFilters = {};
        
        this.bindEvents();
    }

    // Bind reports events
    bindEvents() {
        // Add report button
        document.getElementById('add-report-btn')?.addEventListener('click', () => {
            this.showIncidentForm();
        });

        // Incident form submission
        document.getElementById('incident-form')?.addEventListener('submit', (e) => {
            this.handleIncidentSubmit(e);
        });

        // Search and filter inputs (debounced)
        const searchInputs = document.querySelectorAll('[data-search]');
        searchInputs.forEach(input => {
            input.addEventListener('input', UTILS.debounce(() => this.loadReports(), 500));
        });
    }

    // Initialize reports
    async initialize() {
        try {
            await this.loadReports();
        } catch (error) {
            console.error('Failed to initialize reports:', error);
            UTILS.showNotification('Failed to load reports', 'danger');
        }
    }

    // Load reports data
    async loadReports(page = 1) {
        try {
            const filters = {
                limit: this.itemsPerPage,
                offset: (page - 1) * this.itemsPerPage,
                ...this.currentFilters
            };

            const response = await api.getCrimeIncidents(filters);
            
            this.currentIncidents = response.incidents || [];
            this.totalItems = response.total || this.currentIncidents.length;
            this.currentPage = page;

            this.displayReports();
            this.updatePagination();

        } catch (error) {
            console.error('Failed to load reports:', error);
            UTILS.showNotification('Failed to load reports', 'danger');
        }
    }

    // Display reports in table
    displayReports() {
        const tbody = document.getElementById('reports-tbody');
        if (!tbody) return;

        if (this.currentIncidents.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center py-4">
                        <i class="fas fa-file-alt fa-3x text-muted mb-3"></i>
                        <p class="text-muted">No crime reports found</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = this.currentIncidents.map(incident => this.createReportRow(incident)).join('');
    }

    // Create table row for incident
    createReportRow(incident) {
        const statusConfig = UTILS.getStatusConfig(incident.status);
        const severityConfig = UTILS.getSeverityConfig(incident.severity_level);
        const canEdit = this.canEditIncident(incident);

        return `
            <tr>
                <td>
                    <strong>${incident.incident_number}</strong>
                    <br>
                    <small class="text-muted">
                        ${UTILS.formatDate(incident.reported_date)}
                    </small>
                </td>
                <td>
                    <span class="badge bg-secondary">${incident.crime_type || 'Unknown'}</span>
                    ${incident.crime_category ? `<br><small class="text-muted">${incident.crime_category}</small>` : ''}
                </td>
                <td>
                    <div>${incident.location_name || 'Unknown Location'}</div>
                    <small class="text-muted">
                        ${UTILS.formatCoordinates(
                            incident.coordinates?.coordinates?.[1],
                            incident.coordinates?.coordinates?.[0]
                        )}
                    </small>
                </td>
                <td>
                    <div>${UTILS.formatDate(incident.incident_date)}</div>
                </td>
                <td>
                    <span class="severity-indicator severity-${incident.severity_level}"></span>
                    ${severityConfig.label} (${incident.severity_level})
                </td>
                <td>
                    <span class="status-badge status-${incident.status}">
                        <i class="${statusConfig.icon} me-1"></i>
                        ${statusConfig.label}
                    </span>
                </td>
                <td>
                    <span class="badge bg-info">${incident.ward_name || 'Unknown'}</span>
                </td>
                <td>
                    <div class="btn-group" role="group">
                        <button class="btn btn-sm btn-outline-primary" 
                                onclick="reportsManager.viewIncident(${incident.id})"
                                title="View Details">
                            <i class="fas fa-eye"></i>
                        </button>
                        ${canEdit ? `
                        <button class="btn btn-sm btn-outline-warning" 
                                onclick="reportsManager.editIncident(${incident.id})"
                                title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" 
                                onclick="reportsManager.deleteIncident(${incident.id})"
                                title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `;
    }

    // Check if user can edit incident
    canEditIncident(incident) {
        if (!authManager?.isAuthenticated) return false;
        
        const user = authManager.getUserInfo();
        if (!user) return false;

        // Admin and police can edit any incident
        if (user.role === 'admin' || user.role === 'police') return true;

        // Public users can only edit their own reports
        return user.id === incident.reporter_id;
    }

    // Update pagination
    updatePagination() {
        const pagination = document.getElementById('reports-pagination');
        if (!pagination) return;

        const totalPages = Math.ceil(this.totalItems / this.itemsPerPage);
        
        if (totalPages <= 1) {
            pagination.innerHTML = '';
            return;
        }

        let paginationHTML = '';

        // Previous button
        paginationHTML += `
            <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="reportsManager.goToPage(${this.currentPage - 1})" 
                   ${this.currentPage === 1 ? 'tabindex="-1"' : ''}>
                    <i class="fas fa-chevron-left"></i>
                </a>
            </li>
        `;

        // Page numbers
        const startPage = Math.max(1, this.currentPage - 2);
        const endPage = Math.min(totalPages, startPage + 4);

        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <li class="page-item ${i === this.currentPage ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="reportsManager.goToPage(${i})">${i}</a>
                </li>
            `;
        }

        // Next button
        paginationHTML += `
            <li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
                <a class="page-link" href="#" onclick="reportsManager.goToPage(${this.currentPage + 1})"
                   ${this.currentPage === totalPages ? 'tabindex="-1"' : ''}>
                    <i class="fas fa-chevron-right"></i>
                </a>
            </li>
        `;

        pagination.innerHTML = paginationHTML;
    }

    // Go to specific page
    async goToPage(page) {
        if (page < 1 || page > Math.ceil(this.totalItems / this.itemsPerPage)) return;
        await this.loadReports(page);
    }

    // Show incident form
    showIncidentForm(incident = null) {
        const modal = new bootstrap.Modal(document.getElementById('incidentModal'));
        const form = document.getElementById('incident-form');
        const title = document.getElementById('incident-modal-title');

        // Clear form
        form.reset();

        if (incident) {
            // Edit mode
            title.textContent = 'Edit Crime Incident';
            this.populateIncidentForm(incident);
        } else {
            // Create mode
            title.textContent = 'Report Crime Incident';
            document.getElementById('incident-id').value = '';
            
            // Set default date to now
            const now = new Date();
            const dateTimeString = now.toISOString().slice(0, 16);
            document.getElementById('incident-date').value = dateTimeString;
        }

        modal.show();
    }

    // Populate incident form with data
    populateIncidentForm(incident) {
        document.getElementById('incident-id').value = incident.id;
        document.getElementById('incident-crimeType').value = incident.crime_type_id || '';
        document.getElementById('incident-date').value = 
            incident.incident_date ? new Date(incident.incident_date).toISOString().slice(0, 16) : '';
        document.getElementById('incident-latitude').value = 
            incident.coordinates?.coordinates?.[1] || '';
        document.getElementById('incident-longitude').value = 
            incident.coordinates?.coordinates?.[0] || '';
        document.getElementById('incident-location').value = incident.location_name || '';
        document.getElementById('incident-address').value = incident.address || '';
        document.getElementById('incident-description').value = incident.description || '';
        document.getElementById('incident-severity').value = incident.severity_level || '3';
        document.getElementById('incident-ward').value = incident.ward_id || '';
        document.getElementById('incident-notes').value = incident.notes || '';
    }

    // Handle incident form submission
    async handleIncidentSubmit(event) {
        event.preventDefault();

        const formData = this.getIncidentFormData();
        const incidentId = document.getElementById('incident-id').value;

        // Validation
        if (!this.validateIncidentForm(formData)) {
            return;
        }

        try {
            let response;
            if (incidentId) {
                // Update existing incident
                response = await APIErrorHandler.execute(
                    () => api.updateCrimeIncident(incidentId, formData),
                    'updating incident'
                );
                UTILS.showNotification(CONFIG.SUCCESS.INCIDENT_UPDATED, 'success');
            } else {
                // Create new incident
                response = await APIErrorHandler.execute(
                    () => api.createCrimeIncident(formData),
                    'creating incident'
                );
                UTILS.showNotification(CONFIG.SUCCESS.INCIDENT_CREATED, 'success');
            }

            // Close modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('incidentModal'));
            modal.hide();

            // Reload reports
            await this.loadReports(this.currentPage);

            // Refresh map if available
            if (window.mapManager) {
                window.mapManager.refresh();
            }

        } catch (error) {
            // Error is already handled by APIErrorHandler
            console.error('Failed to save incident:', error);
        }
    }

    // Get form data
    getIncidentFormData() {
        return {
            crimeTypeId: parseInt(document.getElementById('incident-crimeType').value),
            incidentDate: document.getElementById('incident-date').value,
            latitude: parseFloat(document.getElementById('incident-latitude').value),
            longitude: parseFloat(document.getElementById('incident-longitude').value),
            locationName: document.getElementById('incident-location').value.trim(),
            address: document.getElementById('incident-address').value.trim(),
            description: document.getElementById('incident-description').value.trim(),
            severityLevel: parseInt(document.getElementById('incident-severity').value),
            wardId: document.getElementById('incident-ward').value || null,
            notes: document.getElementById('incident-notes').value.trim()
        };
    }

    // Validate incident form
    validateIncidentForm(data) {
        if (!data.crimeTypeId) {
            UTILS.showNotification('Please select a crime type', 'warning');
            return false;
        }

        if (!data.incidentDate) {
            UTILS.showNotification('Please select incident date and time', 'warning');
            return false;
        }

        if (!UTILS.isValidCoordinate(data.latitude, data.longitude)) {
            UTILS.showNotification('Please enter valid coordinates', 'warning');
            return false;
        }

        if (!data.description) {
            UTILS.showNotification('Please provide a description of the incident', 'warning');
            return false;
        }

        return true;
    }

    // View incident details
    async viewIncident(incidentId) {
        try {
            const response = await api.getCrimeIncident(incidentId);
            const incident = response.incident;
            
            // For now, show detailed info in alert (can be replaced with modal)
            const details = this.formatIncidentDetails(incident);
            UTILS.showNotification(`Incident Details: ${details}`, 'info');
            
        } catch (error) {
            console.error('Failed to load incident details:', error);
            UTILS.showNotification('Failed to load incident details', 'danger');
        }
    }

    // Edit incident
    async editIncident(incidentId) {
        try {
            const response = await api.getCrimeIncident(incidentId);
            const incident = response.incident;
            this.showIncidentForm(incident);
            
        } catch (error) {
            console.error('Failed to load incident for editing:', error);
            UTILS.showNotification('Failed to load incident data', 'danger');
        }
    }

    // Delete incident
    async deleteIncident(incidentId) {
        if (!confirm('Are you sure you want to delete this incident? This action cannot be undone.')) {
            return;
        }

        try {
            await APIErrorHandler.execute(
                () => api.deleteCrimeIncident(incidentId),
                'deleting incident'
            );

            UTILS.showNotification(CONFIG.SUCCESS.INCIDENT_DELETED, 'success');
            
            // Reload reports
            await this.loadReports(this.currentPage);

            // Refresh map if available
            if (window.mapManager) {
                window.mapManager.refresh();
            }

        } catch (error) {
            // Error is already handled by APIErrorHandler
            console.error('Failed to delete incident:', error);
        }
    }

    // Format incident details for display
    formatIncidentDetails(incident) {
        const statusConfig = UTILS.getStatusConfig(incident.status);
        const severityConfig = UTILS.getSeverityConfig(incident.severity_level);

        return `
            Incident: ${incident.incident_number}
            Type: ${incident.crime_type}
            Location: ${incident.location_name || 'Unknown'}
            Date: ${UTILS.formatDate(incident.incident_date)}
            Status: ${statusConfig.label}
            Severity: ${severityConfig.label}
            Ward: ${incident.ward_name || 'Unknown'}
            Description: ${incident.description || 'No description'}
        `;
    }

    // Set filters
    setFilters(filters) {
        this.currentFilters = filters;
        this.loadReports(1); // Reset to first page
    }

    // Clear filters
    clearFilters() {
        this.currentFilters = {};
        this.loadReports(1);
    }

    // Export reports to CSV
    exportReports() {
        if (this.currentIncidents.length === 0) {
            UTILS.showNotification('No data to export', 'warning');
            return;
        }

        const csvData = this.generateCSV(this.currentIncidents);
        const blob = new Blob([csvData], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `crime-reports-${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        window.URL.revokeObjectURL(url);
    }

    // Generate CSV data
    generateCSV(incidents) {
        const headers = [
            'Incident Number', 'Crime Type', 'Location', 'Incident Date',
            'Reported Date', 'Status', 'Severity', 'Ward', 'Latitude',
            'Longitude', 'Description', 'Reporter', 'Address'
        ];

        const rows = incidents.map(incident => [
            incident.incident_number,
            incident.crime_type || '',
            incident.location_name || '',
            incident.incident_date,
            incident.reported_date,
            incident.status,
            incident.severity_level,
            incident.ward_name || '',
            incident.coordinates?.coordinates?.[1] || '',
            incident.coordinates?.coordinates?.[0] || '',
            incident.description || '',
            incident.reporter_username || '',
            incident.address || ''
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');

        return csvContent;
    }

    // Refresh reports
    async refresh() {
        await this.loadReports(this.currentPage);
    }
}

// Initialize reports manager
document.addEventListener('DOMContentLoaded', () => {
    window.reportsManager = new ReportsManager();
});