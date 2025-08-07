const { query } = require('../config/database');

// Get all crime types
const getCrimeTypes = async (req, res) => {
    try {
        const result = await query(`
            SELECT id, name, category, severity_level, color_code, description
            FROM crime_types
            ORDER BY name
        `);

        res.json({ crimeTypes: result.rows });
    } catch (error) {
        console.error('Error fetching crime types:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get all wards
const getWards = async (req, res) => {
    try {
        const result = await query(`
            SELECT id, name, code, population, area_km2,
                   ST_AsGeoJSON(geometry) as geometry
            FROM wards
            ORDER BY name
        `);

        const wards = result.rows.map(row => ({
            ...row,
            geometry: row.geometry ? JSON.parse(row.geometry) : null
        }));

        res.json({ wards });
    } catch (error) {
        console.error('Error fetching wards:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get ward by ID
const getWard = async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await query(`
            SELECT id, name, code, population, area_km2,
                   ST_AsGeoJSON(geometry) as geometry
            FROM wards
            WHERE id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Ward not found' });
        }

        const ward = result.rows[0];
        ward.geometry = ward.geometry ? JSON.parse(ward.geometry) : null;

        res.json({ ward });
    } catch (error) {
        console.error('Error fetching ward:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get users (for admin dashboard - police and admin users only)
const getUsers = async (req, res) => {
    try {
        const { role } = req.query;
        
        let whereClause = 'WHERE is_active = true';
        let params = [];
        
        if (role) {
            whereClause += ' AND role = $1';
            params.push(role);
        }

        const result = await query(`
            SELECT id, username, email, role, first_name, last_name, 
                   phone, created_at, is_active
            FROM users
            ${whereClause}
            ORDER BY created_at DESC
        `, params);

        res.json({ users: result.rows });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get dashboard summary data
const getDashboardSummary = async (req, res) => {
    try {
        // Get total counts
        const totalIncidents = await query('SELECT COUNT(*) as count FROM crime_incidents');
        const totalUsers = await query('SELECT COUNT(*) as count FROM users WHERE is_active = true');
        const totalWards = await query('SELECT COUNT(*) as count FROM wards');
        
        // Get recent incidents (last 30 days)
        const recentIncidents = await query(`
            SELECT COUNT(*) as count 
            FROM crime_incidents 
            WHERE incident_date >= NOW() - INTERVAL '30 days'
        `);

        // Get incidents by status
        const incidentsByStatus = await query(`
            SELECT status, COUNT(*) as count
            FROM crime_incidents
            GROUP BY status
            ORDER BY count DESC
        `);

        // Get top crime types (last 30 days)
        const topCrimeTypes = await query(`
            SELECT ct.name, ct.color_code, COUNT(ci.id) as count
            FROM crime_types ct
            LEFT JOIN crime_incidents ci ON ct.id = ci.crime_type_id
                AND ci.incident_date >= NOW() - INTERVAL '30 days'
            GROUP BY ct.id, ct.name, ct.color_code
            ORDER BY count DESC
            LIMIT 5
        `);

        // Get most affected wards (last 30 days)
        const topWards = await query(`
            SELECT w.name, w.code, COUNT(ci.id) as count
            FROM wards w
            LEFT JOIN crime_incidents ci ON w.id = ci.ward_id
                AND ci.incident_date >= NOW() - INTERVAL '30 days'
            GROUP BY w.id, w.name, w.code
            ORDER BY count DESC
            LIMIT 4
        `);

        res.json({
            summary: {
                totalIncidents: parseInt(totalIncidents.rows[0].count),
                totalUsers: parseInt(totalUsers.rows[0].count),
                totalWards: parseInt(totalWards.rows[0].count),
                recentIncidents: parseInt(recentIncidents.rows[0].count),
                incidentsByStatus: incidentsByStatus.rows,
                topCrimeTypes: topCrimeTypes.rows,
                topWards: topWards.rows
            }
        });
    } catch (error) {
        console.error('Error fetching dashboard summary:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    getCrimeTypes,
    getWards,
    getWard,
    getUsers,
    getDashboardSummary
};