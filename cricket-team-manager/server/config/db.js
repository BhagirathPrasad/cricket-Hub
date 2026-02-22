const mongoose = require("mongoose");
const colors = require("colors"); // Optional: npm install colors

const connectDB = async (retryCount = 0) => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI);

        console.log(
            colors.green(`✅ MongoDB Connected: ${conn.connection.host}`)
        );
    } catch (error) {
        console.error(colors.red(`❌ MongoDB connection failed: ${error.message}`));

        // Retry mechanism (up to 5 attempts)
        if (retryCount < 5) {
            console.log(colors.yellow(`Retrying connection (${retryCount + 1}/5)...`));
            setTimeout(() => connectDB(retryCount + 1), 3000); // retry after 3s
        } else {
            console.error(colors.red("Failed to connect after multiple attempts. Exiting."));
            process.exit(1);
        }
    }
};

// Handle graceful shutdown
process.on("SIGINT", async () => {
    await mongoose.disconnect();
    console.log(colors.yellow("\nMongoDB disconnected due to app termination"));
    process.exit(0);
});

module.exports = connectDB;
