import app from "./app.js";
import { env } from "./config/env.js";

app.listen(env.port, () => {
    console.log(`Server is running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
});