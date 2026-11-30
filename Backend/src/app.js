import express from "express";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth.routes.js";
import chatRouter from "./routes/chat.routes.js";
import morgan from "morgan";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const frontendOrigin = process.env.FRONTEND_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:5173";
const frontendDistPath = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../Frontend/dist"
);

app.set("etag", false);
app.set("trust proxy", 1);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("dev"));
app.use(cors({
    origin: frontendOrigin,
    credentials: true,
    methods: [ "GET", "POST", "PUT", "DELETE" ],
}))
app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});
app.use((req, res, next) => {
    if ([ "GET", "HEAD", "OPTIONS" ].includes(req.method)) {
        return next();
    }

    const origin = req.get("Origin");
    if (origin && origin !== frontendOrigin) {
        return res.status(403).json({
            message: "Request origin is not allowed",
            success: false,
        });
    }

    next();
});

// Health check
app.get("/", (req, res) => {
    res.sendFile(path.join(frontendDistPath, "index.html"));
});

app.get("/api/health", (req, res) => {
    res.json({ message: "Server is running" });
});

app.use("/api/auth", authRouter);
app.use("/api/chats", chatRouter);

app.use("/api", (req, res) => {
    res.status(404).json({
        message: "API route not found",
        success: false,
    });
});

app.use(express.static(frontendDistPath));
app.get("/{*path}", (req, res) => {
    res.sendFile(path.join(frontendDistPath, "index.html"));
});

export default app;