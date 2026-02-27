const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const errorHandler = require('./middleware/errorHandler');

// Route files
const auth = require('./routes/auth');
const teams = require('./routes/teams');
const matches = require('./routes/matches');
const fines = require('./routes/fines');
const admin = require('./routes/admin');
const messages = require('./routes/messages');

const app = express();

// ── Dynamic CORS: reads from ALLOWED_ORIGINS env var (comma-separated URLs)
// Example: ALLOWED_ORIGINS=https://cricket-hub.vercel.app,https://www.yoursite.com
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://localhost:3000',
    ...(process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
        : []
    ),
];

// Middleware
app.use(helmet());
app.use(cors({
    origin: (origin, callback) => {
        // allow requests with no origin (mobile apps, curl, Postman)
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// Mount routers
app.use('/api/auth', auth);
app.use('/api/teams', teams);
app.use('/api/matches', matches);
app.use('/api/fines', fines);
app.use('/api/admin', admin);
app.use('/api/messages', messages);

app.get('/', (req, res) => {
    res.send('API is running...');
});

app.use(errorHandler);

module.exports = app;
