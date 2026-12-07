
const express = require("express");

const authMiddleware = require("../middleware/authMiddleware");
const upload = require("../config/upload");

const {
    getProfile,
    updateProfile,
    uploadAvatar,
    removeAvatar
} = require("../controllers/profileController");

const router = express.Router();

// Every profile route requires authentication.
router.use(authMiddleware);

// GET /api/profile
router.get("/", getProfile);

// PATCH /api/profile
router.patch("/", updateProfile);

// POST /api/profile/avatar
router.post(
    "/avatar",
    (req, res, next) => {
        upload.single("avatar")(req, res, (error) => {
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error.message || "Image upload failed"
                });
            }

            next();
        });
    },
    uploadAvatar
);

// DELETE /api/profile/avatar
router.delete("/avatar", removeAvatar);

module.exports = router;
