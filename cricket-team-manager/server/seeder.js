const mongoose = require('mongoose');
const dotenv = require('dotenv');
const colors = require('colors');

// Load env vars
dotenv.config();

// Load models
const User = require('./models/User');
const ROLES = require('./constants/roles');

// Connect to DB
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected: ${conn.connection.host}`.cyan.underline.bold);
    } catch (err) {
        console.error(`Error: ${err.message}`.red);
        process.exit(1);
    }
};

connectDB();

const importData = async () => {
    try {
        const adminUser = {
            username: 'bhagirath',
            email: 'bhagirath@admin.com', // Using a placeholder email as one wasn't provided, but username is unique
            password: 'bhagirath@123',
            role: ROLES.ADMIN
        };

        // Check if user already exists
        const userExists = await User.findOne({ email: adminUser.email });

        if (userExists) {
            console.log('Admin user already exists.'.yellow.inverse);
            process.exit();
        }

        await User.create(adminUser);

        console.log('Admin User Imported...'.green.inverse);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

// Delete data
const deleteData = async () => {
    try {
        await User.deleteMany(); // Be careful with this!
        console.log('Data Destroyed...'.red.inverse);
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

if (process.argv[2] === '-i') {
    importData();
} else if (process.argv[2] === '-d') {
    deleteData();
} else {
    // Default to import if no flag, or just import specific user
    importData();
}
