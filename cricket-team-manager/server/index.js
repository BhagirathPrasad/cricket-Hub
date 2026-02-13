const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Route files
const auth = require('./routes/auth');
const teams = require('./routes/teams');
const matches = require('./routes/matches');
const fines = require('./routes/fines');
const admin = require('./routes/admin');

// Mount routers
app.use('/api/auth', auth);
app.use('/api/teams', teams);
app.use('/api/matches', matches);
app.use('/api/fines', fines);
app.use('/api/admin', admin);

app.get('/', (req, res) => {
    res.send('API is running...');
});

const PORT = process.env.PORT || 5050;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});