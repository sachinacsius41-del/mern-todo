
const jwt = require("jsonwebtoken");
const Session = require("../models/Session");

const authMiddleware = async (req, res, next) => {
    try {
        // Get access token from HttpOnly cookie
        const token = req.cookies?.accessToken;

        if (!token) {
            return res.status(401).json({
                message: "Authentication required. Please log in."
            });
        }

        // Verify JWT
        const decoded = jwt.verify(
            token,
            process.env.ACCESS_TOKEN_SECRET,
            {
                algorithms: ["HS256"],
                issuer: "mern-todo-api",
                audience: "mern-todo-client"
            }
        );

        // Check active session
        const session = await Session.findById(decoded.sid);

        if (!session) {
            return res.status(401).json({
                message: "Session not found. Please log in again."
            });
        }

        if (
            session.revokedAt ||
            session.expiresAt <= new Date() ||
            session.userId.toString() !== decoded.sub
        ) {
            return res.status(401).json({
                message: "Your session has expired. Please log in again."
            });
        }

        // Attach authenticated user to request
        req.user = {
            id: decoded.sub,
            sessionId: decoded.sid
        };

        next();

    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                message: "Access token expired"
            });
        }

        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                message: "Invalid access token"
            });
        }

        console.error("Authentication error:", error.message);

        return res.status(500).json({
            message: "Authentication failed"
        });
    }
};

module.exports = authMiddleware;
