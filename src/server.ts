import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";

const startServer = async (): Promise <void> => {
    try {
        await connectDB();
        app.listen(env.port, () => {
            console.log(`Server is running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
        });
    } catch (error) {
        console.error("Failed to connect PostgreSQL:", error);
        process.exit(1);
    }
};

startServer();


