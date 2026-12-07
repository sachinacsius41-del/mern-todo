
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeft,
    Camera,
    Check,
    ImagePlus,
    LoaderCircle,
    Save,
    Trash2,
    UserRound,
    Mail,
    CalendarDays
} from "lucide-react";

import { profileAPI, getAvatarUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";

const Profile = () => {
    const { checkAuth } = useAuth();
    const fileInputRef = useRef(null);

    const [profile, setProfile] = useState(null);
    const [name, setName] = useState("");
    const [nickname, setNickname] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [removing, setRemoving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // ======================================
    // LOAD PROFILE
    // ======================================

    const loadProfile = async () => {
        try {
            setError("");

            const data = await profileAPI.getProfile();

            setProfile(data.user);
            setName(data.user?.name || "");
            setNickname(data.user?.nickname || "");
        } catch (err) {
            setError(err.message || "Unable to load your profile.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProfile();
    }, []);

    // ======================================
    // UPDATE PROFILE
    // ======================================

    const handleSave = async (event) => {
        event.preventDefault();

        if (name.trim().length < 2 || name.trim().length > 60) {
            setError("Name must be between 2 and 60 characters.");
            return;
        }

        if (nickname.trim().length > 30) {
            setError("Nickname cannot exceed 30 characters.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const data = await profileAPI.updateProfile({
                name: name.trim(),
                nickname: nickname.trim()
            });

            setProfile(data.user);
            setName(data.user.name || "");
            setNickname(data.user.nickname || "");

            await checkAuth();

            setSuccess("Your profile has been updated successfully.");
        } catch (err) {
            setError(err.message || "Unable to update your profile.");
        } finally {
            setSaving(false);
        }
    };

    // ======================================
    // UPLOAD PROFILE PICTURE
    // ======================================

    const handleAvatarUpload = async (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Please select a JPG, PNG or WebP image.");
            event.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image size must be less than 5 MB.");
            event.target.value = "";
            return;
        }

        try {
            setUploading(true);
            setError("");
            setSuccess("");

            const data = await profileAPI.uploadAvatar(file);

            setProfile(data.user);

            await checkAuth();

            setSuccess("Profile picture updated successfully.");
        } catch (err) {
            setError(err.message || "Unable to upload profile picture.");
        } finally {
            setUploading(false);
            event.target.value = "";
        }
    };

    // ======================================
    // REMOVE PROFILE PICTURE
    // ======================================

    const handleRemoveAvatar = async () => {
        if (!profile?.avatarUrl) return;

        const confirmed = window.confirm(
            "Are you sure you want to remove your profile picture?"
        );

        if (!confirmed) return;

        try {
            setRemoving(true);
            setError("");
            setSuccess("");

            const data = await profileAPI.removeAvatar();

            setProfile(data.user);

            await checkAuth();

            setSuccess("Profile picture removed successfully.");
        } catch (err) {
            setError(err.message || "Unable to remove profile picture.");
        } finally {
            setRemoving(false);
        }
    };

    // ======================================
    // DISPLAY VALUES
    // ======================================

    const displayName =
        profile?.nickname?.trim() ||
        profile?.name ||
        "User";

    const initial = displayName.charAt(0).toUpperCase();

    const avatarUrl = getAvatarUrl(profile?.avatarUrl);

    // ======================================
    // LOADING
    // ======================================

    if (loading) {
        return (
            <div className="profile-loading">
                <LoaderCircle className="loading-spinner" size={30} />
                <p>Loading your profile...</p>
            </div>
        );
    }

    // ======================================
    // PROFILE PAGE
    // ======================================

    return (
        <div className="profile-page">

            <div className="profile-container">

                {/* HEADER */}

                <header className="profile-header">
                    <Link to="/dashboard" className="profile-back-link">
                        <ArrowLeft size={18} />
                        Back to Dashboard
                    </Link>

                    <span className="profile-header-label">
                        ACCOUNT MANAGEMENT
                    </span>

                    <h1>My Profile</h1>

                    <p>
                        Manage your personal information and profile picture.
                    </p>
                </header>

                {/* FEEDBACK */}

                {error && (
                    <div className="profile-message profile-error">
                        <span>{error}</span>
                        <button onClick={() => setError("")}>×</button>
                    </div>
                )}

                {success && (
                    <div className="profile-message profile-success">
                        <Check size={17} />
                        <span>{success}</span>
                        <button onClick={() => setSuccess("")}>×</button>
                    </div>
                )}

                <div className="profile-grid">

                    {/* PROFILE PICTURE CARD */}

                    <section className="profile-card avatar-card">

                        <div className="profile-card-heading">
                            <h2>Profile Picture</h2>
                            <p>Your picture helps identify your account.</p>
                        </div>

                        <div className="profile-avatar-wrapper">

                            <div className="profile-avatar">
                                {avatarUrl ? (
                                    <img
                                        src={avatarUrl}
                                        alt="Your profile"
                                    />
                                ) : (
                                    <span>{initial}</span>
                                )}
                            </div>

                            <button
                                className="avatar-camera-button"
                                onClick={() =>
                                    fileInputRef.current?.click()
                                }
                                disabled={uploading}
                                aria-label="Change profile picture"
                            >
                                {uploading ? (
                                    <LoaderCircle size={17} />
                                ) : (
                                    <Camera size={17} />
                                )}
                            </button>

                        </div>

                        <h3>{displayName}</h3>

                        <p className="avatar-email">
                            {profile?.email}
                        </p>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            hidden
                            onChange={handleAvatarUpload}
                        />

                        <button
                            className="avatar-upload-button"
                            onClick={() =>
                                fileInputRef.current?.click()
                            }
                            disabled={uploading}
                        >
                            {uploading ? (
                                <>
                                    <LoaderCircle size={17} />
                                    Uploading...
                                </>
                            ) : (
                                <>
                                    <ImagePlus size={17} />
                                    {avatarUrl ? "Change Picture" : "Upload Picture"}
                                </>
                            )}
                        </button>

                        {avatarUrl && (
                            <button
                                className="avatar-remove-button"
                                onClick={handleRemoveAvatar}
                                disabled={removing}
                            >
                                {removing ? (
                                    <LoaderCircle size={16} />
                                ) : (
                                    <Trash2 size={16} />
                                )}
                                Remove Picture
                            </button>
                        )}

                        <p className="avatar-help">
                            JPG, PNG or WebP. Maximum file size: 5 MB.
                        </p>

                    </section>


                    {/* PERSONAL INFORMATION */}

                    <section className="profile-card details-card">

                        <div className="profile-card-heading">
                            <h2>Personal Information</h2>
                            <p>Update the information associated with your account.</p>
                        </div>

                        <form onSubmit={handleSave}>

                            <div className="profile-form-field">
                                <label htmlFor="profile-name">
                                    Full Name
                                </label>

                                <div className="profile-input-wrapper">
                                    <UserRound size={18} />

                                    <input
                                        id="profile-name"
                                        type="text"
                                        value={name}
                                        onChange={(event) =>
                                            setName(event.target.value)
                                        }
                                        placeholder="Enter your full name"
                                        minLength={2}
                                        maxLength={60}
                                        required
                                    />
                                </div>

                                <small>
                                    Your full name must be between 2 and 60 characters.
                                </small>
                            </div>


                            <div className="profile-form-field">
                                <label htmlFor="profile-nickname">
                                    Nickname
                                </label>

                                <div className="profile-input-wrapper">
                                    <UserRound size={18} />

                                    <input
                                        id="profile-nickname"
                                        type="text"
                                        value={nickname}
                                        onChange={(event) =>
                                            setNickname(event.target.value)
                                        }
                                        placeholder="Enter a nickname (optional)"
                                        maxLength={30}
                                    />
                                </div>

                                <small>
                                    Your nickname will be used as your display name when provided.
                                </small>
                            </div>


                            <div className="profile-form-field">
                                <label htmlFor="profile-email">
                                    Email Address
                                </label>

                                <div className="profile-input-wrapper readonly">
                                    <Mail size={18} />

                                    <input
                                        id="profile-email"
                                        type="email"
                                        value={profile?.email || ""}
                                        readOnly
                                    />
                                </div>

                                <small>
                                    Email address cannot be changed here.
                                </small>
                            </div>


                            <div className="profile-account-info">
                                <CalendarDays size={18} />

                                <div>
                                    <strong>Account Created</strong>
                                    <span>
                                        {profile?.createdAt
                                            ? new Date(
                                                profile.createdAt
                                            ).toLocaleDateString("en-IN", {
                                                day: "numeric",
                                                month: "long",
                                                year: "numeric"
                                            })
                                            : "Not available"}
                                    </span>
                                </div>
                            </div>


                            <div className="profile-form-actions">
                                <button
                                    type="submit"
                                    className="profile-save-button"
                                    disabled={saving}
                                >
                                    {saving ? (
                                        <>
                                            <LoaderCircle size={17} />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save size={17} />
                                            Save Changes
                                        </>
                                    )}
                                </button>
                            </div>

                        </form>

                    </section>

                </div>

            </div>

        </div>
    );
};

export default Profile;
