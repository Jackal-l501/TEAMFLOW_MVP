# TeamFlow Backend

This is the backend API for TeamFlow.

## Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm

### Installation

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   npm start
   ```

## API Endpoints

### Authentication

- `POST /api/auth/register`: Register a new user.
  - Body: `{ "username": "...", "email": "...", "password": "..." }`
- `POST /api/auth/login`: Login and receive a JWT token.
  - Body: `{ "email": "...", "password": "..." }`
  - Returns: `{ "token": "...", "user": { "id": ..., "username": "...", "email": "..." } }`

### Tasks (Authenticated)

- `GET /api/tasks`: List all tasks for the authenticated user.
  - Header: `Authorization: Bearer <token>`
- `POST /api/tasks`: Create a new task.
  - Header: `Authorization: Bearer <token>`
  - Body: `{ "title": "...", "description": "..." }`
- `PUT /api/tasks/:id`: Update a task.
  - Header: `Authorization: Bearer <token>`
  - Body: `{ "title": "...", "description": "...", "status": "..." }`
- `DELETE /api/tasks/:id`: Delete a task.
  - Header: `Authorization: Bearer <token>`

### General

- `GET /health`: Returns the health status of the API.
- `GET /`: Returns a simple greeting.

## Running Tests

To run the unit and integration tests:
```bash
npm test
```
The tests use Jest and Supertest.

## Environment Variables

- `PORT`: The port on which the server will listen (default: 3000).
