# Embakasi West Crime Management System

A comprehensive GIS-based web application for crime management in Embakasi West Constituency, Nairobi, Kenya. This system enables visualization, reporting, and analysis of crime incidents with interactive mapping, hotspot analysis, and statistical dashboards.

## 🌟 Features

### 🗺️ Interactive Crime Mapping
- **Real-time Crime Visualization**: View crime incidents on an interactive Leaflet.js map with WGS 84 (EPSG:4326) coordinate system
- **RGB Symbology**: Color-coded markers based on crime severity levels (Low, Minor, Moderate, High, Critical)
- **Ward Boundaries**: Display of all four Embakasi West wards (Umoja I, Umoja II, Mowlem, Kariobangi South)
- **Crime Hotspots**: Dynamic hotspot analysis with intensity mapping and radius-based clustering
- **Map Controls**: Filtering by date range, crime type, ward, and severity level

### 📊 Analytics Dashboard
- **Statistical Overview**: Total incidents, solved cases, pending investigations, and recent activity
- **Interactive Charts**: 
  - Crime trend analysis over time (line charts)
  - Crime type distribution (doughnut charts)
  - Ward-level incident comparison (bar charts)
  - Severity level distribution analysis
- **Customizable Time Periods**: 30 days, 90 days, or 1 year analysis windows

### 📋 Crime Reporting System
- **Incident Management**: Create, edit, view, and delete crime reports
- **Detailed Information**: Location coordinates, incident type, description, severity, and ward assignment
- **Status Tracking**: Monitor incident status (Reported, Investigating, Solved, Closed)
- **Data Export**: Export crime reports to CSV format for external analysis

### 🔐 User Authentication & Authorization
- **Role-Based Access Control**: 
  - **Public Users**: View maps, create reports
  - **Police Officers**: Full CRUD operations on incidents
  - **Administrators**: Complete system access and user management
- **JWT Authentication**: Secure token-based authentication system
- **User Registration**: Self-service account creation with email verification

### 🛠️ Administrative Features
- **User Management**: Add, edit, and manage system users
- **Data Import/Export**: Support for shapefile import/export and bulk data operations
- **System Analytics**: Usage statistics and performance monitoring
- **Configuration Management**: System settings and parameter configuration

## 🏗️ Technical Architecture

### Backend Stack
- **Node.js** with Express.js framework
- **PostgreSQL** with **PostGIS** extension for spatial data
- **JWT** for authentication and session management
- **bcryptjs** for secure password hashing
- **Helmet** for security headers
- **Rate limiting** for API protection

### Frontend Stack
- **HTML5, CSS3, JavaScript (ES6+)**
- **Bootstrap 5** for responsive UI components
- **Leaflet.js** for interactive mapping
- **Chart.js** for data visualization
- **Font Awesome** for icons

### Database Schema
- **Spatial Tables**: Crime incidents, wards, hotspots with PostGIS geometry support
- **User Management**: Role-based user accounts with authentication
- **Metadata Tables**: Crime types, file uploads, and system configuration
- **Indexing**: Optimized spatial and temporal indexes for performance

## 🚀 Installation & Setup

### Prerequisites
- **Node.js** (version 16 or higher)
- **PostgreSQL** (version 12 or higher) with **PostGIS** extension
- **Git** for version control

### Database Setup

1. **Install PostgreSQL and PostGIS**:
   ```bash
   # Ubuntu/Debian
   sudo apt-get install postgresql postgresql-contrib postgis
   
   # macOS (using Homebrew)
   brew install postgresql postgis
   
   # Windows: Download from postgresql.org
   ```

2. **Create Database**:
   ```bash
   # Connect to PostgreSQL
   sudo -u postgres psql
   
   # Create database and user
   CREATE DATABASE embakasi_crime_db;
   CREATE USER crime_user WITH PASSWORD 'your_secure_password';
   GRANT ALL PRIVILEGES ON DATABASE embakasi_crime_db TO crime_user;
   
   # Connect to the new database
   \c embakasi_crime_db
   
   # Enable PostGIS extension
   CREATE EXTENSION postgis;
   ```

3. **Initialize Database Schema**:
   ```bash
   psql -U crime_user -d embakasi_crime_db -f scripts/init_database.sql
   ```

### Application Setup

1. **Clone Repository**:
   ```bash
   git clone <repository-url>
   cd embakasi-west-crime-gis
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Environment Configuration**:
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials and configuration
   ```

4. **Configure Environment Variables**:
   ```bash
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=embakasi_crime_db
   DB_USER=crime_user
   DB_PASSWORD=your_secure_password
   
   # JWT Configuration
   JWT_SECRET=your_jwt_secret_key_here
   JWT_EXPIRES_IN=24h
   
   # Server Configuration
   PORT=3000
   NODE_ENV=development
   ```

5. **Start Application**:
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

6. **Access Application**:
   - Open your browser and navigate to `http://localhost:3000`
   - Default admin credentials: `admin` / `admin123` (change immediately)

## 📁 Project Structure

```
embakasi-west-crime-gis/
├── backend/
│   ├── config/
│   │   └── database.js          # Database connection configuration
│   ├── controllers/
│   │   ├── authController.js    # Authentication logic
│   │   ├── crimeController.js   # Crime incident management
│   │   └── metadataController.js # Metadata and lookup data
│   ├── middleware/
│   │   └── auth.js              # Authentication middleware
│   ├── models/                  # Database models (if using ORM)
│   ├── routes/
│   │   ├── authRoutes.js        # Authentication endpoints
│   │   ├── crimeRoutes.js       # Crime incident endpoints
│   │   └── metadataRoutes.js    # Metadata endpoints
│   └── utils/                   # Utility functions
├── frontend/
│   ├── css/
│   │   └── styles.css           # Custom styles and responsive design
│   ├── js/
│   │   ├── config.js            # Application configuration
│   │   ├── api.js               # API client and error handling
│   │   ├── auth.js              # Authentication management
│   │   ├── map.js               # Map functionality and GIS features
│   │   ├── dashboard.js         # Analytics and charts
│   │   ├── reports.js           # Report management
│   │   └── app.js               # Main application controller
│   └── assets/                  # Images and static files
├── public/
│   └── index.html               # Main application HTML
├── scripts/
│   └── init_database.sql        # Database initialization script
├── uploads/                     # File upload directory
├── server.js                    # Express server entry point
├── package.json                 # Node.js dependencies
└── README.md                    # Project documentation
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile
- `PUT /api/auth/change-password` - Change password

### Crime Management
- `GET /api/crime/incidents` - Get crime incidents (with filtering)
- `GET /api/crime/incidents/:id` - Get specific incident
- `POST /api/crime/incidents` - Create new incident
- `PUT /api/crime/incidents/:id` - Update incident
- `DELETE /api/crime/incidents/:id` - Delete incident
- `GET /api/crime/statistics` - Get crime statistics
- `GET /api/crime/hotspots` - Get hotspot analysis

### Metadata
- `GET /api/metadata/crime-types` - Get crime types
- `GET /api/metadata/wards` - Get ward information
- `GET /api/metadata/users` - Get users (admin only)
- `GET /api/metadata/dashboard-summary` - Get dashboard data

## 🌍 Geographic Information

### Coordinate System
- **EPSG:4326 (WGS 84)**: World Geodetic System 1984
- **Latitude Range**: -1.28° to -1.35° (Embakasi West bounds)
- **Longitude Range**: 36.85° to 36.92° (Embakasi West bounds)

### Wards Coverage
1. **Umoja I** (EW001)
2. **Umoja II** (EW002) 
3. **Mowlem** (EW003)
4. **Kariobangi South** (EW004)

### Supported Data Formats
- **Input**: GeoJSON, WKT, Latitude/Longitude coordinates
- **Export**: CSV, GeoJSON, Shapefile (planned)
- **Visualization**: Point markers, polygon boundaries, heat maps

## 📊 Crime Classification

### Severity Levels (RGB Color Coding)
1. **Low (1)** - Green (`#28a745`) - Minor offenses, petty theft
2. **Minor (2)** - Teal (`#17a2b8`) - Property damage, minor disputes
3. **Moderate (3)** - Yellow (`#ffc107`) - Burglary, fraud, assault
4. **High (4)** - Orange (`#fd7e14`) - Armed robbery, serious assault
5. **Critical (5)** - Red (`#dc3545`) - Murder, sexual assault, terrorism

### Crime Categories
- **Property Crime**: Theft, burglary, vandalism, fraud
- **Violent Crime**: Assault, robbery, domestic violence, murder
- **Drug Crime**: Trafficking, possession, distribution
- **Financial Crime**: Fraud, embezzlement, money laundering

## 🔒 Security Features

### Authentication Security
- **JWT Tokens**: Secure token-based authentication
- **Password Hashing**: bcryptjs with salt rounds
- **Rate Limiting**: API endpoint protection
- **CORS Configuration**: Cross-origin request control

### Data Protection
- **Input Validation**: Server-side data validation
- **SQL Injection Protection**: Parameterized queries
- **XSS Prevention**: Output encoding and CSP headers
- **Role-Based Access**: Granular permission system

## 🚀 Deployment

### Production Environment
1. **Environment Variables**: Set production values for database and secrets
2. **SSL/TLS**: Configure HTTPS with valid certificates
3. **Database**: Use production PostgreSQL with backup strategy
4. **Process Management**: Use PM2 or similar for process management
5. **Monitoring**: Set up logging and performance monitoring

### Docker Deployment (Optional)
```dockerfile
# Dockerfile example
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🧪 Testing

### Running Tests
```bash
# Run all tests
npm test

# Run specific test suite
npm test -- --grep "Auth"

# Test coverage
npm run test:coverage
```

### API Testing
- Use Postman collection for endpoint testing
- Automated integration tests with Jest
- Database transaction rollback for test isolation

## 🤝 Contributing

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/AmazingFeature`)
3. **Commit** your changes (`git commit -m 'Add some AmazingFeature'`)
4. **Push** to the branch (`git push origin feature/AmazingFeature`)
5. **Open** a Pull Request

### Development Guidelines
- Follow JavaScript ES6+ standards
- Use meaningful commit messages
- Add tests for new features
- Update documentation for API changes
- Ensure responsive design compatibility

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

### Technical Support
- **Email**: support@embakasi-crime.gov
- **Documentation**: [Wiki](https://github.com/your-org/embakasi-west-crime-gis/wiki)
- **Issues**: [GitHub Issues](https://github.com/your-org/embakasi-west-crime-gis/issues)

### Training & Documentation
- **User Manual**: Available in `/docs/user-manual.pdf`
- **Admin Guide**: Available in `/docs/admin-guide.pdf`
- **API Documentation**: Available at `/api/docs` when running
- **Video Tutorials**: [YouTube Playlist](https://youtube.com/playlist)

---

**Built with ❤️ for the Embakasi West Community**

*Enhancing public safety through technology and data-driven insights*
