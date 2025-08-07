// Map Manager for Crime Visualization
class MapManager {
    constructor() {
        this.map = null;
        this.markersLayer = null;
        this.hotspotsLayer = null;
        this.wardsLayer = null;
        this.currentIncidents = [];
        this.currentHotspots = [];
        this.currentWards = [];
        this.showHotspots = false;
        this.filters = {};
        
        this.initializeMap();
        this.bindEvents();
        this.loadInitialData();
    }

    // Initialize Leaflet map
    initializeMap() {
        try {
            // Create map
            this.map = L.map('map', {
                center: CONFIG.MAP.DEFAULT_CENTER,
                zoom: CONFIG.MAP.DEFAULT_ZOOM,
                minZoom: CONFIG.MAP.MIN_ZOOM,
                maxZoom: CONFIG.MAP.MAX_ZOOM
            });

            // Add tile layer
            L.tileLayer(CONFIG.MAP.TILE_LAYER, {
                attribution: CONFIG.MAP.ATTRIBUTION,
                maxZoom: CONFIG.MAP.MAX_ZOOM
            }).addTo(this.map);

            // Create layer groups
            this.markersLayer = L.layerGroup().addTo(this.map);
            this.hotspotsLayer = L.layerGroup();
            this.wardsLayer = L.layerGroup().addTo(this.map);

            // Add map click handler for adding incidents
            this.map.on('click', (e) => this.handleMapClick(e));

            console.log('Map initialized successfully');
        } catch (error) {
            console.error('Failed to initialize map:', error);
            UTILS.showNotification('Failed to load map. Please refresh the page.', 'danger');
        }
    }

    // Bind map-related events
    bindEvents() {
        // Filter controls
        document.getElementById('apply-filters')?.addEventListener('click', () => this.applyFilters());
        document.getElementById('clear-filters')?.addEventListener('click', () => this.clearFilters());
        document.getElementById('toggle-hotspots')?.addEventListener('click', () => this.toggleHotspots());
        document.getElementById('add-incident')?.addEventListener('click', () => this.showIncidentModal());

        // Filter inputs with debounced auto-apply
        const filterInputs = [
            'start-date', 'end-date', 'crime-type-filter', 
            'ward-filter', 'severity-filter'
        ];

        filterInputs.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.addEventListener('change', UTILS.debounce(() => this.applyFilters(), 500));
            }
        });
    }

    // Load initial data
    async loadInitialData() {
        try {
            // Load metadata
            await this.loadMetadata();
            
            // Load crime incidents
            await this.loadCrimeIncidents();
            
            // Load wards
            await this.loadWards();
            
            // Update legend
            this.updateLegend();
            
        } catch (error) {
            console.error('Failed to load initial map data:', error);
        }
    }

    // Load metadata (crime types, wards)
    async loadMetadata() {
        try {
            const [crimeTypesResponse, wardsResponse] = await Promise.all([
                api.getCrimeTypes(),
                api.getWards()
            ]);

            // Populate crime type filter
            const crimeTypeSelect = document.getElementById('crime-type-filter');
            if (crimeTypeSelect) {
                crimeTypeSelect.innerHTML = '<option value="">All Crime Types</option>';
                crimeTypesResponse.crimeTypes.forEach(type => {
                    const option = document.createElement('option');
                    option.value = type.id;
                    option.textContent = type.name;
                    crimeTypeSelect.appendChild(option);
                });
            }

            // Populate incident form crime type select
            const incidentCrimeTypeSelect = document.getElementById('incident-crimeType');
            if (incidentCrimeTypeSelect) {
                incidentCrimeTypeSelect.innerHTML = '<option value="">Select Crime Type</option>';
                crimeTypesResponse.crimeTypes.forEach(type => {
                    const option = document.createElement('option');
                    option.value = type.id;
                    option.textContent = type.name;
                    incidentCrimeTypeSelect.appendChild(option);
                });
            }

            // Populate ward filter
            const wardSelect = document.getElementById('ward-filter');
            if (wardSelect) {
                wardSelect.innerHTML = '<option value="">All Wards</option>';
                wardsResponse.wards.forEach(ward => {
                    const option = document.createElement('option');
                    option.value = ward.id;
                    option.textContent = ward.name;
                    wardSelect.appendChild(option);
                });
            }

            // Populate incident form ward select
            const incidentWardSelect = document.getElementById('incident-ward');
            if (incidentWardSelect) {
                incidentWardSelect.innerHTML = '<option value="">Auto-detect from coordinates</option>';
                wardsResponse.wards.forEach(ward => {
                    const option = document.createElement('option');
                    option.value = ward.id;
                    option.textContent = ward.name;
                    incidentWardSelect.appendChild(option);
                });
            }

            this.currentWards = wardsResponse.wards;

        } catch (error) {
            console.error('Failed to load metadata:', error);
        }
    }

    // Load crime incidents
    async loadCrimeIncidents(filters = {}) {
        try {
            const response = await api.getCrimeIncidents(filters);
            this.currentIncidents = response.incidents;
            this.displayIncidents();
            
        } catch (error) {
            console.error('Failed to load crime incidents:', error);
            UTILS.showNotification('Failed to load crime data', 'danger');
        }
    }

    // Load wards
    async loadWards() {
        try {
            if (this.currentWards.length > 0) {
                this.displayWards();
            }
        } catch (error) {
            console.error('Failed to load wards:', error);
        }
    }

    // Display crime incidents on map
    displayIncidents() {
        // Clear existing markers
        this.markersLayer.clearLayers();

        if (!this.currentIncidents || this.currentIncidents.length === 0) {
            return;
        }

        this.currentIncidents.forEach(incident => {
            if (!incident.coordinates || !incident.coordinates.coordinates) return;

            const [lng, lat] = incident.coordinates.coordinates;
            const severityConfig = UTILS.getSeverityConfig(incident.severity_level);

            // Create custom marker
            const marker = L.circleMarker([lat, lng], {
                radius: severityConfig.size,
                fillColor: severityConfig.color,
                color: '#fff',
                weight: 2,
                opacity: 1,
                fillOpacity: 0.8
            });

            // Create popup content
            const popupContent = this.createIncidentPopup(incident);
            marker.bindPopup(popupContent, { maxWidth: 300 });

            // Add to layer
            this.markersLayer.addLayer(marker);
        });

        // Fit map to markers if any exist
        if (this.markersLayer.getLayers().length > 0) {
            const group = new L.featureGroup(this.markersLayer.getLayers());
            this.map.fitBounds(group.getBounds().pad(0.1));
        }
    }

    // Display wards on map
    displayWards() {
        this.wardsLayer.clearLayers();

        this.currentWards.forEach(ward => {
            if (!ward.geometry) return;

            try {
                const geoJsonLayer = L.geoJSON(ward.geometry, {
                    style: {
                        color: '#007bff',
                        weight: 2,
                        opacity: 0.8,
                        fillColor: '#007bff',
                        fillOpacity: 0.1
                    }
                });

                geoJsonLayer.bindPopup(`
                    <div class="popup-header">${ward.name}</div>
                    <div class="popup-info">
                        <div class="info-row">
                            <span class="info-label">Code:</span>
                            <span>${ward.code || 'N/A'}</span>
                        </div>
                        ${ward.population ? `
                        <div class="info-row">
                            <span class="info-label">Population:</span>
                            <span>${ward.population.toLocaleString()}</span>
                        </div>
                        ` : ''}
                        ${ward.area_km2 ? `
                        <div class="info-row">
                            <span class="info-label">Area:</span>
                            <span>${ward.area_km2} km²</span>
                        </div>
                        ` : ''}
                    </div>
                `);

                this.wardsLayer.addLayer(geoJsonLayer);
            } catch (error) {
                console.error('Error displaying ward:', ward.name, error);
            }
        });
    }

    // Create incident popup content
    createIncidentPopup(incident) {
        const statusConfig = UTILS.getStatusConfig(incident.status);
        const severityConfig = UTILS.getSeverityConfig(incident.severity_level);

        return `
            <div class="popup-header">
                <i class="${statusConfig.icon} me-1"></i>
                ${incident.crime_type} - ${incident.incident_number}
            </div>
            <div class="popup-info">
                <div class="info-row">
                    <span class="info-label">Location:</span>
                    <span>${incident.location_name || 'Unknown'}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Date:</span>
                    <span>${UTILS.formatDate(incident.incident_date)}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Severity:</span>
                    <span>
                        <span class="severity-indicator severity-${incident.severity_level}"></span>
                        ${severityConfig.label} (${incident.severity_level})
                    </span>
                </div>
                <div class="info-row">
                    <span class="info-label">Status:</span>
                    <span class="status-badge status-${incident.status}">${statusConfig.label}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Ward:</span>
                    <span>${incident.ward_name || 'Unknown'}</span>
                </div>
                ${incident.description ? `
                <div class="info-row">
                    <span class="info-label">Description:</span>
                    <span>${incident.description}</span>
                </div>
                ` : ''}
            </div>
            <div class="popup-actions">
                <button class="btn btn-sm btn-outline-primary" onclick="mapManager.viewIncidentDetails(${incident.id})">
                    <i class="fas fa-eye"></i> View Details
                </button>
                ${window.authManager && window.authManager.isAuthenticated ? `
                <button class="btn btn-sm btn-outline-warning" onclick="mapManager.editIncident(${incident.id})">
                    <i class="fas fa-edit"></i> Edit
                </button>
                ` : ''}
            </div>
        `;
    }

    // Apply current filters
    async applyFilters() {
        const filters = this.getCurrentFilters();
        this.filters = filters;
        
        // Save filters to storage
        UTILS.storage.set(CONFIG.STORAGE_KEYS.FILTERS, filters);
        
        // Reload incidents with filters
        await this.loadCrimeIncidents(filters);
        
        // Reload hotspots if shown
        if (this.showHotspots) {
            await this.loadHotspots(filters);
        }
    }

    // Get current filter values
    getCurrentFilters() {
        return {
            startDate: document.getElementById('start-date')?.value || '',
            endDate: document.getElementById('end-date')?.value || '',
            crimeType: document.getElementById('crime-type-filter')?.value || '',
            ward: document.getElementById('ward-filter')?.value || '',
            severity: document.getElementById('severity-filter')?.value || ''
        };
    }

    // Clear all filters
    clearFilters() {
        document.getElementById('start-date').value = '';
        document.getElementById('end-date').value = '';
        document.getElementById('crime-type-filter').value = '';
        document.getElementById('ward-filter').value = '';
        document.getElementById('severity-filter').value = '';
        
        this.filters = {};
        UTILS.storage.remove(CONFIG.STORAGE_KEYS.FILTERS);
        
        this.applyFilters();
    }

    // Toggle hotspots display
    async toggleHotspots() {
        this.showHotspots = !this.showHotspots;
        
        const button = document.getElementById('toggle-hotspots');
        
        if (this.showHotspots) {
            button.classList.remove('btn-info');
            button.classList.add('btn-warning');
            button.innerHTML = '<i class="fas fa-fire me-1"></i>Hide Hotspots';
            
            await this.loadHotspots(this.filters);
            this.map.addLayer(this.hotspotsLayer);
        } else {
            button.classList.remove('btn-warning');
            button.classList.add('btn-info');
            button.innerHTML = '<i class="fas fa-fire me-1"></i>Toggle Hotspots';
            
            this.map.removeLayer(this.hotspotsLayer);
            this.hotspotsLayer.clearLayers();
        }
    }

    // Load and display hotspots
    async loadHotspots(filters = {}) {
        try {
            const response = await api.getCrimeHotspots(filters);
            this.currentHotspots = response.hotspots;
            this.displayHotspots();
            
        } catch (error) {
            console.error('Failed to load hotspots:', error);
            UTILS.showNotification('Failed to load hotspot data', 'danger');
        }
    }

    // Display hotspots on map
    displayHotspots() {
        this.hotspotsLayer.clearLayers();

        if (!this.currentHotspots || this.currentHotspots.length === 0) {
            return;
        }

        this.currentHotspots.forEach(hotspot => {
            if (!hotspot.coordinates || !hotspot.coordinates.coordinates) return;

            const [lng, lat] = hotspot.coordinates.coordinates;
            const hotspotConfig = CONFIG.HOTSPOTS[hotspot.hotspot_level] || CONFIG.HOTSPOTS[1];

            const circle = L.circle([lat, lng], {
                color: hotspotConfig.color,
                fillColor: hotspotConfig.color,
                fillOpacity: 0.4,
                radius: hotspotConfig.radius
            });

            circle.bindPopup(`
                <div class="popup-header">Crime Hotspot</div>
                <div class="popup-info">
                    <div class="info-row">
                        <span class="info-label">Level:</span>
                        <span>${hotspot.hotspot_level}/5</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Incidents:</span>
                        <span>${hotspot.incident_count}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">Crime Types:</span>
                        <span>${hotspot.crime_types ? hotspot.crime_types.join(', ') : 'Various'}</span>
                    </div>
                </div>
            `);

            this.hotspotsLayer.addLayer(circle);
        });
    }

    // Handle map click for adding incidents
    handleMapClick(e) {
        if (!window.authManager || !window.authManager.isAuthenticated) {
            return; // Only authenticated users can add incidents
        }

        const addIncidentBtn = document.getElementById('add-incident');
        if (addIncidentBtn && !addIncidentBtn.disabled) {
            this.showIncidentModal(e.latlng.lat, e.latlng.lng);
        }
    }

    // Show incident form modal
    showIncidentModal(lat = null, lng = null) {
        const modal = new bootstrap.Modal(document.getElementById('incidentModal'));
        
        // Clear form
        document.getElementById('incident-form').reset();
        document.getElementById('incident-id').value = '';
        document.getElementById('incident-modal-title').textContent = 'Report Crime Incident';
        
        // Set coordinates if provided
        if (lat && lng) {
            document.getElementById('incident-latitude').value = lat.toFixed(6);
            document.getElementById('incident-longitude').value = lng.toFixed(6);
        }
        
        // Set default date to now
        const now = new Date();
        const dateTimeString = now.toISOString().slice(0, 16);
        document.getElementById('incident-date').value = dateTimeString;
        
        modal.show();
    }

    // View incident details
    async viewIncidentDetails(incidentId) {
        try {
            const response = await api.getCrimeIncident(incidentId);
            const incident = response.incident;
            
            // Show incident details (could be a modal or navigate to details page)
            UTILS.showNotification(`Viewing details for incident ${incident.incident_number}`, 'info');
            
        } catch (error) {
            console.error('Failed to load incident details:', error);
            UTILS.showNotification('Failed to load incident details', 'danger');
        }
    }

    // Edit incident
    editIncident(incidentId) {
        // Implementation for editing incident
        UTILS.showNotification('Edit functionality coming soon!', 'info');
    }

    // Update legend
    updateLegend() {
        const legend = document.getElementById('map-legend');
        if (!legend) return;

        let legendHTML = '';

        // Add severity legend
        legendHTML += '<div class="mb-2"><strong>Severity Levels:</strong></div>';
        Object.entries(CONFIG.SEVERITY).forEach(([level, config]) => {
            legendHTML += `
                <div class="legend-item">
                    <div class="legend-color" style="background-color: ${config.color}"></div>
                    <span class="legend-label">${config.label} (${level})</span>
                </div>
            `;
        });

        // Add status legend
        legendHTML += '<div class="mt-3 mb-2"><strong>Status:</strong></div>';
        Object.entries(CONFIG.STATUS).forEach(([status, config]) => {
            legendHTML += `
                <div class="legend-item">
                    <i class="${config.icon}" style="color: ${config.color}; width: 16px;"></i>
                    <span class="legend-label">${config.label}</span>
                </div>
            `;
        });

        legend.innerHTML = legendHTML;
    }

    // Refresh map data
    async refresh() {
        await this.loadCrimeIncidents(this.filters);
        if (this.showHotspots) {
            await this.loadHotspots(this.filters);
        }
    }

    // Get map bounds for API queries
    getMapBounds() {
        const bounds = this.map.getBounds();
        return {
            southwest: bounds.getSouthWest(),
            northeast: bounds.getNorthEast()
        };
    }
}

// Initialize map manager when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('map')) {
        window.mapManager = new MapManager();
    }
});