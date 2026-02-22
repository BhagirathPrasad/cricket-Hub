# Cricket Team Management System

A full-stack MERN application for managing cricket teams, matches, and fines.

## Features
- **Authentication**: Role-based login (Admin, Leader, Player).
- **Team Management**: Create teams, join requests, manage members.
- **Match Management**: Schedule matches with location.
- **Fine Management**: Track and pay fines.
- **Dashboards**: Dedicated views for functionality based on roles.

## Prerequisites
- Node.js installed
- MongoDB installed and running locally on default port (27017)

## Getting Started

### 1. Setup Backend
Open a terminal and run:
```bash
cd server
npm install
# Ensure MongoDB is running locally
npm run dev
```
The server will start on port 5050.

### 2. Setup Frontend
Open a new terminal and run:
```bash
cd client
npm install
npm run dev
```
The frontend will start on http://localhost:5173.

## Usage
1. **Register** a new user.
   - Select 'Leader' to create a new team.
   - Select 'Player' to join an existing team.
2. **Login** with your credentials.
3. **Leader**: Create a team using the dashboard form.
4. **Player**: See available teams and request to join.
5. **Admin**: View system stats at `/admin/dashboard` (login as admin).

## Tech Stack
- MongoDB, Express, React, Node.js
- Tailwind CSS
- JWT Authentication
