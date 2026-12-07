
const csrfMiddleware = (req, res, next) => {
    const safeMethods = ["GET", "HEAD", "OPTIONS"];

    if (safeMethods.includes(req.method)) {
        return next();
    }

    const allowedOrigin = process.env.CLIENT_URL;
    const requestOrigin = req.get("Origin");

    if (!allowedOrigin || requestOrigin !== allowedOrigin) {
        return res.status(403).json({
            message: "Request origin not allowed"
        });
    }

    next();
};

module.exports = csrfMiddleware;
