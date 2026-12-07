
const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const sharp = require("sharp");

const User = require("../models/User");

const uploadDirectory = path.resolve(
    process.cwd(),
    process.env.UPLOAD_DIR || "uploads/profiles"
);

// ==========================================
// SAFE USER PROFILE RESPONSE
// ==========================================

const getSafeProfile = (user) => {
    return {
        id: user._id,
        name: user.name,
        nickname: user.nickname || "",
        email: user.email,
        avatarUrl: user.avatarUrl || "",
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
    };
};


// ==========================================
// GET PROFILE
// ==========================================

const getProfile = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            user: getSafeProfile(user)
        });

    } catch (error) {
        next(error);
    }
};


// ==========================================
// UPDATE PROFILE DETAILS
// ==========================================

const updateProfile = async (req, res, next) => {
    try {
        const { name, nickname } = req.body;

        const updates = {};

        if (name !== undefined) {
            if (
                typeof name !== "string" ||
                name.trim().length < 2 ||
                name.trim().length > 60
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Name must be between 2 and 60 characters"
                });
            }

            updates.name = name.trim();
        }

        if (nickname !== undefined) {
            if (
                typeof nickname !== "string" ||
                nickname.trim().length > 30
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Nickname must not exceed 30 characters"
                });
            }

            updates.nickname = nickname.trim();
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid profile updates provided"
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: getSafeProfile(user)
        });

    } catch (error) {
        next(error);
    }
};


// ==========================================
// UPLOAD PROFILE PICTURE
// ==========================================

const uploadAvatar = async (req, res, next) => {
    let newFilename = null;

    try {
        if (!req.file || !req.file.buffer) {
            return res.status(400).json({
                success: false,
                message: "Please select a profile picture"
            });
        }

        // Validate the actual image content.
        const metadata = await sharp(req.file.buffer, {
            limitInputPixels: 40_000_000
        }).metadata();

        const allowedFormats = ["jpeg", "png", "webp"];

        if (!allowedFormats.includes(metadata.format)) {
            return res.status(400).json({
                success: false,
                message: "Invalid image. Upload a JPG, PNG or WebP file."
            });
        }

        if (
            !metadata.width ||
            !metadata.height ||
            metadata.width > 10000 ||
            metadata.height > 10000
        ) {
            return res.status(400).json({
                success: false,
                message: "Image dimensions are not supported"
            });
        }

        await fs.mkdir(uploadDirectory, {
            recursive: true
        });

        // Create a unique filename.
        newFilename = `${crypto.randomUUID()}.webp`;

        const newFilePath = path.join(
            uploadDirectory,
            newFilename
        );

        // Resize and convert the image to WebP.
        await sharp(req.file.buffer, {
            limitInputPixels: 40_000_000
        })
            .rotate()
            .resize(512, 512, {
                fit: "cover",
                position: "attention",
                withoutEnlargement: true
            })
            .webp({
                quality: 85
            })
            .toFile(newFilePath);

        // Get the previous profile picture.
        const user = await User.findById(req.user.id);

        if (!user) {
            await fs.unlink(newFilePath).catch(() => {});

            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const previousFilename = user.avatarFilename;

        user.avatarFilename = newFilename;
        user.avatarUrl = `/uploads/profiles/${newFilename}`;

        await user.save();

        // Remove the old image after the database update succeeds.
        if (previousFilename) {
            const safePreviousFilename = path.basename(
                previousFilename
            );

            const previousFilePath = path.join(
                uploadDirectory,
                safePreviousFilename
            );

            await fs.unlink(previousFilePath).catch(() => {});
        }

        res.status(200).json({
            success: true,
            message: "Profile picture updated successfully",
            user: getSafeProfile(user)
        });

    } catch (error) {
        // Clean up an uploaded file if the operation fails.
        if (newFilename) {
            await fs.unlink(
                path.join(uploadDirectory, newFilename)
            ).catch(() => {});
        }

        if (error.message?.includes("Input buffer")) {
            return res.status(400).json({
                success: false,
                message: "The uploaded file is not a valid image"
            });
        }

        next(error);
    }
};


// ==========================================
// REMOVE PROFILE PICTURE
// ==========================================

const removeAvatar = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const previousFilename = user.avatarFilename;

        user.avatarFilename = "";
        user.avatarUrl = "";

        await user.save();

        if (previousFilename) {
            const safeFilename = path.basename(previousFilename);

            const filePath = path.join(
                uploadDirectory,
                safeFilename
            );

            await fs.unlink(filePath).catch(() => {});
        }

        res.status(200).json({
            success: true,
            message: "Profile picture removed successfully",
            user: getSafeProfile(user)
        });

    } catch (error) {
        next(error);
    }
};


module.exports = {
    getProfile,
    updateProfile,
    uploadAvatar,
    removeAvatar
};
