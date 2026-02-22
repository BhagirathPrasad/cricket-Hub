const mongoose = require('mongoose');
const dotenv = require('dotenv');
const colors = require('colors');
const User = require('./models/User');
const ROLES = require('./constants/roles');

dotenv.config();

const checkAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected`.cyan.underline.bold);

        const email = 'bhagirath@admin.com';
        const user = await User.findOne({ email }).select('+password');

        if (!user) {
            console.log('Admin user NOT found!'.red.bold);
        } else {
            console.log('Admin user FOUND:'.green.bold);
            console.log(`ID: ${user._id}`);
            console.log(`Email: ${user.email}`);
            console.log(`Role: ${user.role}`);
            console.log(`Password Hash: ${user.password}`);

            const isMatch = await user.matchPassword('bhagirath@123');
            console.log(`Password 'bhagirath@123' match: ${isMatch}`.yellow.bold);
        }

        process.exit();
    } catch (err) {
        console.error(`Error: ${err.message}`.red);
        process.exit(1);
    }
};

checkAdmin();
