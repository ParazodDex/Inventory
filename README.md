npm# SanBriIMS - Inventory Management System

A full-stack authentication system built with React, Node.js, Express, and PostgreSQL.

## Tech Stack

- **Frontend:** React 18, React Router, Axios
- **Backend:** Node.js, Express.js
- **Database:** PostgreSQL
- **Authentication:** JWT (JSON Web Tokens), bcrypt

## Project Structure

```
SanBriIMS/
├── Backend/          # Node.js/Express backend
├── FrontEnd/         # React frontend
└── Database/         # Database schema and configuration
```

## Setup Instructions

### 1. Database Setup

1. Make sure PostgreSQL is installed and running
2. Create a database named `sanbriims`:
   ```sql
   CREATE DATABASE sanbriims;
   ```
3. Run the schema file to create the users table:
   ```bash
   psql -U postgres -d sanbriims -f Database/schema.sql
   ```

### 2. Backend Setup

1. Navigate to the Backend folder:
   ```bash
   cd Backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the Backend folder with your PostgreSQL credentials:
   ```
   PORT=5000
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=sanbriims
   DB_USER=postgres
   DB_PASSWORD=your_database_password
   JWT_SECRET=your_secure_secret_key
   ```

4. Start the backend server:
   ```bash
   npm start
   ```
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

The backend will run on `http://localhost:5000`

### 3. Frontend Setup

1. Navigate to the FrontEnd folder:
   ```bash
   cd FrontEnd
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the React development server:
   ```bash
   npm start
   ```

The frontend will run on `http://localhost:3000`

## API Endpoints

### Authentication

- **POST** `/api/auth/register` - Register a new user
  ```json
  {
    "username": "johndoe",
    "email": "john@example.com",
    "password": "password123"
  }
  ```

- **POST** `/api/auth/login` - Login user
  ```json
  {
    "email": "john@example.com",
    "password": "password123"
  }
  ```

- **GET** `/api/health` - Health check endpoint

## Features

- ✅ User Registration with validation
- ✅ User Login with JWT authentication
- ✅ Password hashing with bcrypt
- ✅ Protected dashboard route
- ✅ Responsive UI design
- ✅ Error handling and user feedback
- ✅ Token-based authentication
- ✅ Logout functionality

## Frontend Routes

- `/` - Redirects to login
- `/login` - Login page
- `/register` - Registration page
- `/dashboard` - Protected dashboard (requires authentication)

## Security Features

- Passwords are hashed using bcrypt (10 salt rounds)
- JWT tokens for stateless authentication
- Token stored in localStorage
- Protected routes require valid token
- Password validation (minimum 6 characters)
- Unique email and username constraints

## Database Schema

### Users Table
```sql
- id (SERIAL PRIMARY KEY)
- username (VARCHAR(50) UNIQUE)
- email (VARCHAR(100) UNIQUE)
- password_hash (VARCHAR(255))
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

## Development

### Backend Development
```bash
cd Backend
npm run dev
```

### Frontend Development
```bash
cd FrontEnd
npm start
```

## Notes

- Make sure PostgreSQL is running before starting the backend
- Update the database credentials in `Backend/.env` file
- The frontend proxy is configured to connect to `http://localhost:5000`
- JWT tokens expire after 24 hours

## Next Steps

- Implement password reset functionality
- Add email verification
- Implement role-based access control
- Add profile management
- Add more inventory management features
- Implement refresh tokens
- Add input sanitization
- Set up proper logging

## License

Private Project
