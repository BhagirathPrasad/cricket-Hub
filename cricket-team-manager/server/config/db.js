const mongoose = require("mongoose");
const colors = require("colors"); // Optional: npm install colors

const connectDB = (retryCount = 0) => {
    return new Promise(async (resolve, reject) => {
        try {
            const conn = await mongoose.connect(process.env.MONGO_URI);
            console.log(
                colors.green(`✅ MongoDB Connected: ${conn.connection.host}`)
            );
            resolve();
        } catch (error) {
            console.error(colors.red(`❌ MongoDB connection failed: ${error.message}`));

            if (retryCount < 5) {
                console.log(colors.yellow(`Retrying connection (${retryCount + 1}/5)...`));
                setTimeout(() => {
                    connectDB(retryCount + 1).then(resolve).catch(reject);
                }, 3000);
            } else {
                console.error(colors.red("Failed to connect after multiple attempts."));
                reject(error);
            }
        }
    });
};

// Handle graceful shutdown
process.on("SIGINT", async () => {
    await mongoose.disconnect();
    console.log(colors.yellow("\nMongoDB disconnected due to app termination"));
    process.exit(0);
});

module.exports = connectDB;
