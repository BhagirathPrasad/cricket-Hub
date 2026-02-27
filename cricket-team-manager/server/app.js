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

// Middleware
app.use(helmet());
app.use(cors({
    origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:3000'],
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
