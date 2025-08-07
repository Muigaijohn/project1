-- Embakasi West Crime Management Database Schema
-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create database (run this separately)
-- CREATE DATABASE embakasi_crime_db;

-- Users table for authentication
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'public' CHECK (role IN ('admin', 'police', 'public')),
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    phone VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- Wards table for Embakasi West Constituency
CREATE TABLE wards (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) UNIQUE,
    population INTEGER,
    area_km2 DECIMAL(10,2),
    geometry GEOMETRY(POLYGON, 4326),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crime types lookup table
CREATE TABLE crime_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    category VARCHAR(50),
    severity_level INTEGER CHECK (severity_level BETWEEN 1 AND 5),
    color_code VARCHAR(7), -- RGB hex color
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crime incidents table
CREATE TABLE crime_incidents (
    id SERIAL PRIMARY KEY,
    incident_number VARCHAR(50) UNIQUE,
    crime_type_id INTEGER REFERENCES crime_types(id),
    ward_id INTEGER REFERENCES wards(id),
    location_name VARCHAR(200),
    description TEXT,
    incident_date TIMESTAMP NOT NULL,
    reported_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) DEFAULT 'reported' CHECK (status IN ('reported', 'investigating', 'solved', 'closed')),
    severity_level INTEGER CHECK (severity_level BETWEEN 1 AND 5),
    reporter_id INTEGER REFERENCES users(id),
    assigned_officer_id INTEGER REFERENCES users(id),
    coordinates GEOMETRY(POINT, 4326) NOT NULL,
    address TEXT,
    notes TEXT,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crime hotspots table (for pre-calculated hotspot analysis)
CREATE TABLE crime_hotspots (
    id SERIAL PRIMARY KEY,
    ward_id INTEGER REFERENCES wards(id),
    crime_type_id INTEGER REFERENCES crime_types(id),
    hotspot_level INTEGER CHECK (hotspot_level BETWEEN 1 AND 5),
    incident_count INTEGER,
    area_geometry GEOMETRY(POLYGON, 4326),
    analysis_date DATE,
    time_period_start DATE,
    time_period_end DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- File uploads table for shapefiles and documents
CREATE TABLE file_uploads (
    id SERIAL PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255),
    file_path VARCHAR(500),
    file_type VARCHAR(50),
    file_size INTEGER,
    uploaded_by INTEGER REFERENCES users(id),
    upload_purpose VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default wards for Embakasi West
INSERT INTO wards (name, code) VALUES 
    ('Umoja I', 'EW001'),
    ('Umoja II', 'EW002'),
    ('Mowlem', 'EW003'),
    ('Kariobangi South', 'EW004');

-- Insert default crime types with severity levels and colors
INSERT INTO crime_types (name, category, severity_level, color_code, description) VALUES 
    ('Theft', 'Property Crime', 2, '#FFA500', 'Theft of personal property'),
    ('Burglary', 'Property Crime', 3, '#FF6347', 'Breaking and entering'),
    ('Robbery', 'Violent Crime', 4, '#DC143C', 'Theft involving force or threat'),
    ('Assault', 'Violent Crime', 3, '#B22222', 'Physical attack on a person'),
    ('Domestic Violence', 'Violent Crime', 4, '#8B0000', 'Violence within domestic settings'),
    ('Drug Trafficking', 'Drug Crime', 3, '#9932CC', 'Illegal drug distribution'),
    ('Vandalism', 'Property Crime', 1, '#32CD32', 'Destruction of property'),
    ('Fraud', 'Financial Crime', 2, '#FF8C00', 'Financial deception'),
    ('Murder', 'Violent Crime', 5, '#000000', 'Unlawful killing'),
    ('Sexual Assault', 'Violent Crime', 5, '#800000', 'Sexual violence');

-- Create spatial indexes for better performance
CREATE INDEX idx_crime_incidents_geom ON crime_incidents USING GIST (coordinates);
CREATE INDEX idx_wards_geom ON wards USING GIST (geometry);
CREATE INDEX idx_hotspots_geom ON crime_hotspots USING GIST (area_geometry);

-- Create indexes for common queries
CREATE INDEX idx_crime_incidents_date ON crime_incidents (incident_date);
CREATE INDEX idx_crime_incidents_type ON crime_incidents (crime_type_id);
CREATE INDEX idx_crime_incidents_ward ON crime_incidents (ward_id);
CREATE INDEX idx_crime_incidents_status ON crime_incidents (status);

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_crime_incidents_updated_at BEFORE UPDATE ON crime_incidents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create a default admin user (password: admin123 - should be changed)
INSERT INTO users (username, email, password_hash, role, first_name, last_name) VALUES 
    ('admin', 'admin@embakasi-crime.gov', '$2a$10$8K1p/a0dURXAL1IAL4Z5xuiYTNNwCXyrsIbvMgfKfBgXJROHsXnZ.', 'admin', 'System', 'Administrator');

-- Sample crime incidents for testing (Embakasi West coordinates)
INSERT INTO crime_incidents (incident_number, crime_type_id, ward_id, location_name, description, incident_date, coordinates, address, severity_level) VALUES 
    ('EW2024001', 1, 1, 'Umoja Shopping Center', 'Mobile phone theft', '2024-01-15 14:30:00', ST_GeomFromText('POINT(36.8833 -1.3167)', 4326), 'Umoja I Ward, Nairobi', 2),
    ('EW2024002', 3, 2, 'Umoja II Estate', 'Armed robbery at residence', '2024-01-16 22:15:00', ST_GeomFromText('POINT(36.8845 -1.3175)', 4326), 'Umoja II Ward, Nairobi', 4),
    ('EW2024003', 7, 3, 'Mowlem Primary School', 'Vandalism of school property', '2024-01-17 08:00:00', ST_GeomFromText('POINT(36.8820 -1.3150)', 4326), 'Mowlem Ward, Nairobi', 1);