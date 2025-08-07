const { query, spatialQuery } = require('../config/database');
const moment = require('moment');

// Get all crime incidents with optional filtering
const getCrimeIncidents = async (req, res) => {
    try {
        const {
            crimeType,
            ward,
            startDate,
            endDate,
            severity,
            status,
            bounds,
            limit = 1000,
            offset = 0
        } = req.query;

        let whereConditions = ['1=1'];
        let params = [];
        let paramCount = 0;

        // Build dynamic WHERE clause
        if (crimeType) {
            paramCount++;
            whereConditions.push(`ci.crime_type_id = $${paramCount}`);
            params.push(crimeType);
        }

        if (ward) {
            paramCount++;
            whereConditions.push(`ci.ward_id = $${paramCount}`);
            params.push(ward);
        }

        if (startDate) {
            paramCount++;
            whereConditions.push(`ci.incident_date >= $${paramCount}`);
            params.push(startDate);
        }

        if (endDate) {
            paramCount++;
            whereConditions.push(`ci.incident_date <= $${paramCount}`);
            params.push(endDate);
        }

        if (severity) {
            paramCount++;
            whereConditions.push(`ci.severity_level = $${paramCount}`);
            params.push(severity);
        }

        if (status) {
            paramCount++;
            whereConditions.push(`ci.status = $${paramCount}`);
            params.push(status);
        }

        // Spatial bounds filtering (southwest and northeast coordinates)
        if (bounds) {
            const [swLng, swLat, neLng, neLat] = bounds.split(',').map(Number);
            paramCount++;
            whereConditions.push(`ST_Within(ci.coordinates, ST_MakeEnvelope($${paramCount}, $${paramCount + 1}, $${paramCount + 2}, $${paramCount + 3}, 4326))`);
            params.push(swLng, swLat, neLng, neLat);
            paramCount += 3;
        }

        // Add limit and offset
        paramCount++;
        const limitClause = `LIMIT $${paramCount}`;
        params.push(limit);

        paramCount++;
        const offsetClause = `OFFSET $${paramCount}`;
        params.push(offset);

        const queryText = `
            SELECT 
                ci.id,
                ci.incident_number,
                ci.location_name,
                ci.description,
                ci.incident_date,
                ci.reported_date,
                ci.status,
                ci.severity_level,
                ci.address,
                ci.notes,
                ci.is_verified,
                ST_AsGeoJSON(ci.coordinates) as coordinates,
                ct.name as crime_type,
                ct.category as crime_category,
                ct.color_code,
                w.name as ward_name,
                w.code as ward_code,
                u1.username as reporter_username,
                u2.username as assigned_officer
            FROM crime_incidents ci
            LEFT JOIN crime_types ct ON ci.crime_type_id = ct.id
            LEFT JOIN wards w ON ci.ward_id = w.id
            LEFT JOIN users u1 ON ci.reporter_id = u1.id
            LEFT JOIN users u2 ON ci.assigned_officer_id = u2.id
            WHERE ${whereConditions.join(' AND ')}
            ORDER BY ci.incident_date DESC
            ${limitClause} ${offsetClause}
        `;

        const result = await query(queryText, params);

        // Transform coordinates from GeoJSON string to object
        const incidents = result.rows.map(row => ({
            ...row,
            coordinates: JSON.parse(row.coordinates)
        }));

        res.json({
            incidents,
            total: incidents.length,
            limit: parseInt(limit),
            offset: parseInt(offset)
        });

    } catch (error) {
        console.error('Error fetching crime incidents:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get crime incident by ID
const getCrimeIncident = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await query(`
            SELECT 
                ci.*,
                ST_AsGeoJSON(ci.coordinates) as coordinates,
                ct.name as crime_type,
                ct.category as crime_category,
                ct.color_code,
                w.name as ward_name,
                w.code as ward_code,
                u1.username as reporter_username,
                u1.first_name as reporter_first_name,
                u1.last_name as reporter_last_name,
                u2.username as assigned_officer,
                u2.first_name as officer_first_name,
                u2.last_name as officer_last_name
            FROM crime_incidents ci
            LEFT JOIN crime_types ct ON ci.crime_type_id = ct.id
            LEFT JOIN wards w ON ci.ward_id = w.id
            LEFT JOIN users u1 ON ci.reporter_id = u1.id
            LEFT JOIN users u2 ON ci.assigned_officer_id = u2.id
            WHERE ci.id = $1
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Crime incident not found' });
        }

        const incident = result.rows[0];
        incident.coordinates = JSON.parse(incident.coordinates);

        res.json({ incident });

    } catch (error) {
        console.error('Error fetching crime incident:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Create new crime incident
const createCrimeIncident = async (req, res) => {
    try {
        const {
            crimeTypeId,
            wardId,
            locationName,
            description,
            incidentDate,
            latitude,
            longitude,
            address,
            notes,
            severityLevel
        } = req.body;

        // Validate required fields
        if (!crimeTypeId || !latitude || !longitude || !incidentDate) {
            return res.status(400).json({ 
                error: 'Crime type, coordinates, and incident date are required' 
            });
        }

        // Generate incident number
        const year = new Date().getFullYear();
        const countResult = await query(
            'SELECT COUNT(*) as count FROM crime_incidents WHERE EXTRACT(YEAR FROM incident_date) = $1',
            [year]
        );
        const incidentNumber = `EW${year}${String(parseInt(countResult.rows[0].count) + 1).padStart(4, '0')}`;

        // Determine ward if not provided (based on coordinates)
        let finalWardId = wardId;
        if (!finalWardId) {
            const wardResult = await query(`
                SELECT id FROM wards 
                WHERE ST_Contains(geometry, ST_GeomFromText('POINT($1 $2)', 4326))
                LIMIT 1
            `, [longitude, latitude]);
            
            if (wardResult.rows.length > 0) {
                finalWardId = wardResult.rows[0].id;
            }
        }

        const result = await query(`
            INSERT INTO crime_incidents (
                incident_number, crime_type_id, ward_id, location_name, description,
                incident_date, coordinates, address, notes, severity_level, reporter_id
            ) VALUES ($1, $2, $3, $4, $5, $6, ST_GeomFromText('POINT($7 $8)', 4326), $9, $10, $11, $12)
            RETURNING id, incident_number, created_at
        `, [
            incidentNumber, crimeTypeId, finalWardId, locationName, description,
            incidentDate, longitude, latitude, address, notes, severityLevel, req.user.id
        ]);

        const newIncident = result.rows[0];

        res.status(201).json({
            message: 'Crime incident created successfully',
            incident: {
                id: newIncident.id,
                incidentNumber: newIncident.incident_number,
                createdAt: newIncident.created_at
            }
        });

    } catch (error) {
        console.error('Error creating crime incident:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Update crime incident
const updateCrimeIncident = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            crimeTypeId,
            wardId,
            locationName,
            description,
            incidentDate,
            latitude,
            longitude,
            address,
            notes,
            severityLevel,
            status,
            assignedOfficerId
        } = req.body;

        // Check if incident exists
        const existingIncident = await query(
            'SELECT id, reporter_id FROM crime_incidents WHERE id = $1',
            [id]
        );

        if (existingIncident.rows.length === 0) {
            return res.status(404).json({ error: 'Crime incident not found' });
        }

        // Check permissions (reporter can edit their own, police/admin can edit any)
        const incident = existingIncident.rows[0];
        if (req.user.role === 'public' && incident.reporter_id !== req.user.id) {
            return res.status(403).json({ error: 'You can only edit your own reports' });
        }

        // Build dynamic update query
        let updateFields = [];
        let params = [];
        let paramCount = 0;

        const fieldsToUpdate = {
            crime_type_id: crimeTypeId,
            ward_id: wardId,
            location_name: locationName,
            description: description,
            incident_date: incidentDate,
            address: address,
            notes: notes,
            severity_level: severityLevel,
            status: status,
            assigned_officer_id: assignedOfficerId
        };

        Object.entries(fieldsToUpdate).forEach(([field, value]) => {
            if (value !== undefined) {
                paramCount++;
                updateFields.push(`${field} = $${paramCount}`);
                params.push(value);
            }
        });

        // Handle coordinates update
        if (latitude !== undefined && longitude !== undefined) {
            paramCount++;
            updateFields.push(`coordinates = ST_GeomFromText('POINT($${paramCount} $${paramCount + 1})', 4326)`);
            params.push(longitude, latitude);
            paramCount++;
        }

        if (updateFields.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        paramCount++;
        params.push(id);

        const updateQuery = `
            UPDATE crime_incidents 
            SET ${updateFields.join(', ')}
            WHERE id = $${paramCount}
            RETURNING id, updated_at
        `;

        const result = await query(updateQuery, params);

        res.json({
            message: 'Crime incident updated successfully',
            incident: result.rows[0]
        });

    } catch (error) {
        console.error('Error updating crime incident:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Delete crime incident
const deleteCrimeIncident = async (req, res) => {
    try {
        const { id } = req.params;

        // Check if incident exists and user permissions
        const existingIncident = await query(
            'SELECT id, reporter_id FROM crime_incidents WHERE id = $1',
            [id]
        );

        if (existingIncident.rows.length === 0) {
            return res.status(404).json({ error: 'Crime incident not found' });
        }

        const incident = existingIncident.rows[0];
        if (req.user.role === 'public' && incident.reporter_id !== req.user.id) {
            return res.status(403).json({ error: 'You can only delete your own reports' });
        }

        await query('DELETE FROM crime_incidents WHERE id = $1', [id]);

        res.json({ message: 'Crime incident deleted successfully' });

    } catch (error) {
        console.error('Error deleting crime incident:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get crime statistics and analytics
const getCrimeStatistics = async (req, res) => {
    try {
        const { 
            startDate = moment().subtract(30, 'days').format('YYYY-MM-DD'),
            endDate = moment().format('YYYY-MM-DD'),
            wardId 
        } = req.query;

        let wardCondition = '';
        let params = [startDate, endDate];
        let paramCount = 2;

        if (wardId) {
            paramCount++;
            wardCondition = `AND ci.ward_id = $${paramCount}`;
            params.push(wardId);
        }

        // Get crime counts by type
        const crimeByTypeQuery = `
            SELECT 
                ct.name,
                ct.category,
                ct.color_code,
                COUNT(ci.id) as count
            FROM crime_types ct
            LEFT JOIN crime_incidents ci ON ct.id = ci.crime_type_id 
                AND ci.incident_date BETWEEN $1 AND $2 ${wardCondition}
            GROUP BY ct.id, ct.name, ct.category, ct.color_code
            ORDER BY count DESC
        `;

        // Get crime counts by ward
        const crimeByWardQuery = `
            SELECT 
                w.name,
                w.code,
                COUNT(ci.id) as count
            FROM wards w
            LEFT JOIN crime_incidents ci ON w.id = ci.ward_id 
                AND ci.incident_date BETWEEN $1 AND $2
            GROUP BY w.id, w.name, w.code
            ORDER BY count DESC
        `;

        // Get crime trend over time (daily)
        const crimeTrendQuery = `
            SELECT 
                DATE(ci.incident_date) as date,
                COUNT(ci.id) as count
            FROM crime_incidents ci
            WHERE ci.incident_date BETWEEN $1 AND $2 ${wardCondition}
            GROUP BY DATE(ci.incident_date)
            ORDER BY date
        `;

        // Get severity distribution
        const severityQuery = `
            SELECT 
                severity_level,
                COUNT(*) as count
            FROM crime_incidents
            WHERE incident_date BETWEEN $1 AND $2 ${wardCondition}
            GROUP BY severity_level
            ORDER BY severity_level
        `;

        const [crimeByType, crimeByWard, crimeTrend, severityDist] = await Promise.all([
            query(crimeByTypeQuery, params),
            query(crimeByWardQuery, wardId ? [startDate, endDate] : params),
            query(crimeTrendQuery, params),
            query(severityQuery, params)
        ]);

        res.json({
            period: { startDate, endDate },
            statistics: {
                crimeByType: crimeByType.rows,
                crimeByWard: crimeByWard.rows,
                crimeTrend: crimeTrend.rows,
                severityDistribution: severityDist.rows
            }
        });

    } catch (error) {
        console.error('Error fetching crime statistics:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Get crime hotspots
const getCrimeHotspots = async (req, res) => {
    try {
        const { 
            crimeTypeId,
            days = 30,
            gridSize = 0.005 // Approximately 500m grid
        } = req.query;

        let crimeTypeCondition = '';
        let params = [days, gridSize];
        let paramCount = 2;

        if (crimeTypeId) {
            paramCount++;
            crimeTypeCondition = `AND crime_type_id = $${paramCount}`;
            params.push(crimeTypeId);
        }

        const hotspotQuery = `
            WITH grid AS (
                SELECT 
                    ST_MakePoint(
                        generate_series(-1.35, -1.28, $2),
                        generate_series(36.85, 36.92, $2)
                    ) as center
            ),
            incidents_in_grid AS (
                SELECT 
                    g.center,
                    COUNT(ci.id) as incident_count,
                    ARRAY_AGG(DISTINCT ct.name) as crime_types
                FROM grid g
                LEFT JOIN crime_incidents ci ON ST_DWithin(
                    ST_Transform(g.center, 3857), 
                    ST_Transform(ci.coordinates, 3857), 
                    500
                ) AND ci.incident_date >= NOW() - INTERVAL '$1 days' ${crimeTypeCondition}
                LEFT JOIN crime_types ct ON ci.crime_type_id = ct.id
                GROUP BY g.center
                HAVING COUNT(ci.id) > 0
            )
            SELECT 
                ST_AsGeoJSON(center) as coordinates,
                incident_count,
                crime_types,
                CASE 
                    WHEN incident_count >= 10 THEN 5
                    WHEN incident_count >= 7 THEN 4
                    WHEN incident_count >= 5 THEN 3
                    WHEN incident_count >= 3 THEN 2
                    ELSE 1
                END as hotspot_level
            FROM incidents_in_grid
            ORDER BY incident_count DESC
        `;

        const result = await query(hotspotQuery, params);

        const hotspots = result.rows.map(row => ({
            ...row,
            coordinates: JSON.parse(row.coordinates)
        }));

        res.json({ hotspots });

    } catch (error) {
        console.error('Error fetching crime hotspots:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    getCrimeIncidents,
    getCrimeIncident,
    createCrimeIncident,
    updateCrimeIncident,
    deleteCrimeIncident,
    getCrimeStatistics,
    getCrimeHotspots
};