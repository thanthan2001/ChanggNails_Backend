# Backend API

A well-structured Node.js backend API built with Express.js, MongoDB, and JWT authentication.

## Features

- 🔐 JWT-based authentication
- 🛡️ Password hashing with bcrypt
- 📝 Input validation with express-validator
- 🔒 Security middleware (helmet, cors)
- 📊 Request logging with morgan
- 🗄️ MongoDB with Mongoose ODM
- ⚡ Environment-based configuration

## Tech Stack

- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **express-validator** - Input validation
- **helmet** - Security headers
- **cors** - Cross-origin resource sharing
- **morgan** - HTTP request logger
- **dotenv** - Environment variables

## Project Structure

```
/project-root
├── src/
│   ├── config/
│   │   └── db.js                 # Database configuration
│   ├── controllers/
│   │   └── userController.js     # User business logic
│   ├── models/
│   │   └── User.js              # User data model
│   ├── routes/
│   │   └── userRoutes.js        # User routes
│   ├── middleware/
│   │   ├── authMiddleware.js    # JWT authentication
│   │   ├── errorHandler.js      # Global error handling
│   │   └── validateMiddleware.js # Input validation
│   └── server.js                # Main server file
├── package.json
├── env.example                  # Environment variables template
└── README.md
```

## Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd backend-api
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp env.example .env
   ```

   Edit `.env` file with your configuration:

   ```env
   MONGO_URI=mongodb://localhost:27017/backend-api
   JWT_SECRET=your-super-secret-jwt-key-here
   PORT=5000
   NODE_ENV=development
   BASE_URL=http://localhost:3000
   ```

4. **Start MongoDB**
   Make sure MongoDB is running on your system.

## Running the Server

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

The server will start on `http://localhost:5000` (or the PORT specified in your .env file).

## API Endpoints

### Authentication

#### Register User

```http
POST /api/users/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123"
}
```

**Response:**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "64f8a1b2c3d4e5f6a7b8c9d0",
      "name": "John Doe",
      "email": "john@example.com",
      "createdAt": "2023-09-19T10:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Login User

```http
POST /api/users/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "Password123"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "64f8a1b2c3d4e5f6a7b8c9d0",
      "name": "John Doe",
      "email": "john@example.com",
      "createdAt": "2023-09-19T10:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Get User Profile

```http
GET /api/users/profile
Authorization: Bearer <your-jwt-token>
```

**Response:**

```json
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "user": {
      "id": "64f8a1b2c3d4e5f6a7b8c9d0",
      "name": "John Doe",
      "email": "john@example.com",
      "createdAt": "2023-09-19T10:00:00.000Z"
    }
  }
}
```

### Health Check

#### Server Health

```http
GET /health
```

**Response:**

```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2023-09-19T10:00:00.000Z",
  "environment": "development"
}
```

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email",
      "value": "invalid-email"
    }
  ]
}
```

## Validation Rules

### User Registration

- **name**: 2-50 characters, required
- **email**: Valid email format, required, unique
- **password**: Minimum 6 characters, must contain uppercase, lowercase, and number

### User Login

- **email**: Valid email format, required
- **password**: Required

## Security Features

- Password hashing with bcrypt (12 rounds)
- JWT tokens with 7-day expiration
- Helmet for security headers
- CORS protection
- Input validation and sanitization
- Global error handling

## Environment Variables

| Variable     | Description                | Default                                 |
| ------------ | -------------------------- | --------------------------------------- |
| `MONGO_URI`  | MongoDB connection string  | `mongodb://localhost:27017/backend-api` |
| `JWT_SECRET` | Secret key for JWT signing | Required                                |
| `PORT`       | Server port                | `5000`                                  |
| `NODE_ENV`   | Environment mode           | `development`                           |
| `BASE_URL`   | Frontend URL for CORS      | `http://localhost:3000`                 |

## Development

### Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm test` - Run tests (not implemented yet)

### Code Style

- Follow Node.js best practices
- Use async/await for asynchronous operations
- Implement proper error handling
- Use meaningful variable and function names

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details
