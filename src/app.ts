import express, { Application } from "express";
import cors from "cors";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/error.middleware.js";
import cookieParser from "cookie-parser";

const app: Application = express();

app.use(express.static("public"));

// Core middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true}));

// API routes
app.use("/api", routes);

// Global Error Handler (Must be registered last)
app.use(errorHandler);

export default app;