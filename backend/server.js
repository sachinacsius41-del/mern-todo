
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const path = require("path");

require("dotenv").config();

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const passwordResetRoutes = require("./routes/passwordResetRoutes");
const profileRoutes = require("./routes/profileRoutes");

const authMiddleware = require("./middleware/authMiddleware");
const csrfMiddleware = require("./middleware/csrfMiddleware");
const errorMiddleware = require("./middleware/errorMiddleware");

const Todo = require("./models/Todo");

const app = express();

app.disable("x-powered-by");

// ==========================================
// SECURITY HEADERS
// ==========================================

app.use(
    helmet({
        crossOriginResourcePolicy: {
            policy: "cross-origin"
        }
    })
);

// ==========================================
// CORS CONFIGURATION
// ==========================================

app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type"]
    })
);

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(csrfMiddleware);

// ==========================================
// LOCAL PROFILE IMAGE ACCESS
// ==========================================

app.use(
    "/uploads",
    express.static(path.resolve(process.cwd(), "uploads"), {
        index: false,
        dotfiles: "deny",
        maxAge: "1d"
    })
);

// ==========================================
// API RATE LIMITING
// ==========================================

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        message: "Too many requests. Please try again later."
    }
});

app.use("/api", apiLimiter);

// ==========================================
// HOME
// ==========================================

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Secure MERN Todo API is running!"
    });
});

// ==========================================
// AUTHENTICATION
// ==========================================

app.use("/api/auth", authRoutes);
app.use("/api/auth", passwordResetRoutes);

// ==========================================
// PROFILE
// ==========================================

app.use("/api/profile", profileRoutes);

// ==========================================
// GET TODOS
// ==========================================

app.get("/api/todos", authMiddleware, async (req, res, next) => {
    try {
        const todos = await Todo.find({
            userId: req.user.id
        }).sort({
            createdAt: -1
        });

        res.status(200).json(todos);
    } catch (error) {
        next(error);
    }
});

// ==========================================
// CREATE TODO
// ==========================================

app.post("/api/todos", authMiddleware, async (req, res, next) => {
    try {
        const title = req.body.title;

        if (
            typeof title !== "string" ||
            !title.trim() ||
            title.trim().length > 200
        ) {
            return res.status(400).json({
                message: "Enter a valid task title (maximum 200 characters)"
            });
        }

        const todo = await Todo.create({
            title: title.trim(),
            userId: req.user.id
        });

        res.status(201).json(todo);
    } catch (error) {
        next(error);
    }
});

// ==========================================
// UPDATE TODO
// ==========================================

app.put("/api/todos/:id", authMiddleware, async (req, res, next) => {
    try {
        const updates = {};

        if (typeof req.body.title === "string") {
            const title = req.body.title.trim();

            if (!title || title.length > 200) {
                return res.status(400).json({
                    message: "Enter a valid task title"
                });
            }

            updates.title = title;
        }

        if (typeof req.body.completed === "boolean") {
            updates.completed = req.body.completed;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "No valid updates provided"
            });
        }

        const todo = await Todo.findOneAndUpdate(
            {
                _id: req.params.id,
                userId: req.user.id
            },
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!todo) {
            return res.status(404).json({
                message: "Todo not found"
            });
        }

        res.status(200).json(todo);
    } catch (error) {
        next(error);
    }
});

// ==========================================
// DELETE TODO
// ==========================================

app.delete("/api/todos/:id", authMiddleware, async (req, res, next) => {
    try {
        const todo = await Todo.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!todo) {
            return res.status(404).json({
                message: "Todo not found"
            });
        }

        res.status(200).json({
            message: "Todo deleted successfully"
        });
    } catch (error) {
        next(error);
    }
});

// ==========================================
// ERROR HANDLING
// ==========================================

app.use(errorMiddleware);

// ==========================================
// START SERVER
// ==========================================

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log("-----------------------------------");
            console.log("MERN TODO BACKEND STARTED");
            console.log(`Server: http://localhost:${PORT}`);
            console.log(`Client: ${process.env.CLIENT_URL}`);
            console.log("Security: Helmet + CORS + CSRF");
            console.log("Password Reset: Gmail SMTP");
            console.log("Profile Pictures: Local Storage");
            console.log("Image Policy: Cross-Origin Enabled");
            console.log("-----------------------------------");
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
