// Dashboard Manager for Crime Analytics
class DashboardManager {
    constructor() {
        this.charts = {};
        this.currentPeriod = 30; // days
        this.dashboardData = null;
        
        this.bindEvents();
    }

    // Bind dashboard events
    bindEvents() {
        // Period selection buttons
        document.querySelectorAll('[data-period]').forEach(button => {
            button.addEventListener('click', (e) => this.changePeriod(e));
        });
    }

    // Initialize dashboard
    async initialize() {
        try {
            await this.loadDashboardData();
            this.updateSummaryCards();
            this.initializeCharts();
        } catch (error) {
            console.error('Failed to initialize dashboard:', error);
            UTILS.showNotification('Failed to load dashboard data', 'danger');
        }
    }

    // Load dashboard data
    async loadDashboardData() {
        try {
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - this.currentPeriod);

            const [statisticsResponse, summaryResponse] = await Promise.all([
                api.getCrimeStatistics({
                    startDate: startDate.toISOString().split('T')[0],
                    endDate: endDate.toISOString().split('T')[0]
                }),
                authManager?.isAuthenticated ? api.getDashboardSummary() : Promise.resolve({ summary: {} })
            ]);

            this.dashboardData = {
                statistics: statisticsResponse.statistics,
                summary: summaryResponse.summary || {}
            };

        } catch (error) {
            console.error('Failed to load dashboard data:', error);
            throw error;
        }
    }

    // Update summary cards
    updateSummaryCards() {
        if (!this.dashboardData || !this.dashboardData.summary) return;

        const summary = this.dashboardData.summary;

        // Total incidents
        const totalIncidentsEl = document.getElementById('total-incidents');
        if (totalIncidentsEl) {
            totalIncidentsEl.textContent = summary.totalIncidents || 0;
        }

        // Recent incidents
        const recentIncidentsEl = document.getElementById('recent-incidents');
        if (recentIncidentsEl) {
            recentIncidentsEl.textContent = summary.recentIncidents || 0;
        }

        // Status-based counts
        const statusCounts = this.getStatusCounts(summary.incidentsByStatus || []);
        
        const solvedCasesEl = document.getElementById('solved-cases');
        if (solvedCasesEl) {
            solvedCasesEl.textContent = statusCounts.solved || 0;
        }

        const investigatingCasesEl = document.getElementById('investigating-cases');
        if (investigatingCasesEl) {
            investigatingCasesEl.textContent = statusCounts.investigating || 0;
        }
    }

    // Get status counts from data
    getStatusCounts(statusData) {
        const counts = { solved: 0, investigating: 0, reported: 0, closed: 0 };
        
        statusData.forEach(item => {
            if (counts.hasOwnProperty(item.status)) {
                counts[item.status] = parseInt(item.count);
            }
        });

        return counts;
    }

    // Initialize all charts
    initializeCharts() {
        this.initializeCrimeTrendChart();
        this.initializeCrimeTypesChart();
        this.initializeWardsChart();
        this.initializeSeverityChart();
    }

    // Initialize crime trend chart
    initializeCrimeTrendChart() {
        const ctx = document.getElementById('crime-trend-chart');
        if (!ctx) return;

        const trendData = this.dashboardData.statistics.crimeTrend || [];
        
        // Prepare data
        const labels = trendData.map(item => {
            const date = new Date(item.date);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
        
        const data = trendData.map(item => parseInt(item.count));

        // Destroy existing chart if exists
        if (this.charts.trendChart) {
            this.charts.trendChart.destroy();
        }

        this.charts.trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Crime Incidents',
                    data: data,
                    borderColor: '#007bff',
                    backgroundColor: 'rgba(0, 123, 255, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Date'
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Number of Incidents'
                        },
                        beginAtZero: true
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                }
            }
        });
    }

    // Initialize crime types chart
    initializeCrimeTypesChart() {
        const ctx = document.getElementById('crime-types-chart');
        if (!ctx) return;

        const crimeTypeData = this.dashboardData.statistics.crimeByType || [];
        
        // Prepare data
        const labels = crimeTypeData.map(item => item.name);
        const data = crimeTypeData.map(item => parseInt(item.count));
        const colors = crimeTypeData.map(item => item.color_code || this.getRandomColor());

        // Destroy existing chart if exists
        if (this.charts.crimeTypesChart) {
            this.charts.crimeTypesChart.destroy();
        }

        this.charts.crimeTypesChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors,
                    borderColor: '#ffffff',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed;
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((value / total) * 100).toFixed(1);
                                return `${label}: ${value} (${percentage}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    // Initialize wards chart
    initializeWardsChart() {
        const ctx = document.getElementById('wards-chart');
        if (!ctx) return;

        const wardData = this.dashboardData.statistics.crimeByWard || [];
        
        // Take top 6 wards
        const topWards = wardData.slice(0, 6);
        
        const labels = topWards.map(item => item.name);
        const data = topWards.map(item => parseInt(item.count));

        // Destroy existing chart if exists
        if (this.charts.wardsChart) {
            this.charts.wardsChart.destroy();
        }

        this.charts.wardsChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Incidents',
                    data: data,
                    backgroundColor: 'rgba(54, 162, 235, 0.8)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Wards'
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Number of Incidents'
                        },
                        beginAtZero: true
                    }
                }
            }
        });
    }

    // Initialize severity chart
    initializeSeverityChart() {
        const ctx = document.getElementById('severity-chart');
        if (!ctx) return;

        const severityData = this.dashboardData.statistics.severityDistribution || [];
        
        // Prepare data for all severity levels (1-5)
        const labels = ['Low (1)', 'Minor (2)', 'Moderate (3)', 'High (4)', 'Critical (5)'];
        const data = [1, 2, 3, 4, 5].map(level => {
            const found = severityData.find(item => item.severity_level === level);
            return found ? parseInt(found.count) : 0;
        });
        
        const colors = [
            CONFIG.SEVERITY[1].color,
            CONFIG.SEVERITY[2].color,
            CONFIG.SEVERITY[3].color,
            CONFIG.SEVERITY[4].color,
            CONFIG.SEVERITY[5].color
        ];

        // Destroy existing chart if exists
        if (this.charts.severityChart) {
            this.charts.severityChart.destroy();
        }

        this.charts.severityChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Incidents',
                    data: data,
                    backgroundColor: colors,
                    borderColor: colors.map(color => color.replace('0.8', '1')),
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Severity Level'
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: 'Number of Incidents'
                        },
                        beginAtZero: true
                    }
                }
            }
        });
    }

    // Change time period
    async changePeriod(event) {
        const period = parseInt(event.target.dataset.period);
        
        // Update active button
        document.querySelectorAll('[data-period]').forEach(btn => {
            btn.classList.remove('active');
        });
        event.target.classList.add('active');
        
        this.currentPeriod = period;
        
        // Reload data and update charts
        try {
            await this.loadDashboardData();
            this.updateSummaryCards();
            this.initializeCharts();
        } catch (error) {
            console.error('Failed to update dashboard:', error);
            UTILS.showNotification('Failed to update dashboard data', 'danger');
        }
    }

    // Generate random color for chart
    getRandomColor() {
        const colors = [
            '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
            '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    // Refresh dashboard data
    async refresh() {
        await this.initialize();
    }

    // Destroy all charts
    destroy() {
        Object.values(this.charts).forEach(chart => {
            if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
            }
        });
        this.charts = {};
    }

    // Export chart as image
    exportChart(chartName) {
        const chart = this.charts[chartName];
        if (!chart) {
            UTILS.showNotification('Chart not found', 'warning');
            return;
        }

        const url = chart.toBase64Image();
        const link = document.createElement('a');
        link.download = `${chartName}-${new Date().toISOString().split('T')[0]}.png`;
        link.href = url;
        link.click();
    }

    // Print dashboard
    printDashboard() {
        window.print();
    }
}

// Initialize dashboard manager
document.addEventListener('DOMContentLoaded', () => {
    window.dashboardManager = new DashboardManager();
});