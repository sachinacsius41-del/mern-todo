import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";

import {
    LockKeyhole,
    Eye,
    EyeOff,
    CheckCircle2,
    ArrowLeft
} from "lucide-react";

import { authAPI } from "../services/api";

const ResetPassword = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();

    const token = searchParams.get("token");

    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");

        if (!token) {
            setError("This password reset link is invalid.");
            return;
        }

        if (password.length < 12) {
            setError(
                "Your password must contain at least 12 characters."
            );
            return;
        }

        if (new TextEncoder().encode(password).length > 72) {
            setError("Your password is too long.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            await authAPI.resetPassword(token, password);

            setSuccess(true);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">

                <Link to="/login" className="auth-back-link">
                    <ArrowLeft size={17} />
                    Back to login
                </Link>

                <div className="auth-brand-icon">
                    <LockKeyhole size={26} />
                </div>

                {success ? (
                    <>
                        <h1>Password updated!</h1>

                        <div className="auth-success">
                            <CheckCircle2 size={20} />
                            <span>
                                Your password has been changed
                                successfully.
                            </span>
                        </div>

                        <button
                            className="auth-submit"
                            onClick={() => navigate("/login")}
                        >
                            Continue to login
                        </button>
                    </>
                ) : (
                    <>
                        <h1>Set a new password</h1>

                        <p className="auth-description">
                            Create a new secure password for
                            your TaskFlow account.
                        </p>

                        <form onSubmit={handleSubmit}>

                            <label htmlFor="password">
                                New password
                            </label>

                            <div className="auth-input-wrapper">
                                <LockKeyhole size={18} />

                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter new password"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    minLength={12}
                                    maxLength={72}
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>

                            <label htmlFor="confirmPassword">
                                Confirm new password
                            </label>

                            <div className="auth-input-wrapper">
                                <LockKeyhole size={18} />

                                <input
                                    id="confirmPassword"
                                    type={showConfirm ? "text" : "password"}
                                    placeholder="Confirm new password"
                                    value={confirmPassword}
                                    onChange={(e) =>
                                        setConfirmPassword(e.target.value)
                                    }
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() =>
                                        setShowConfirm(!showConfirm)
                                    }
                                    aria-label="Toggle confirmation visibility"
                                >
                                    {showConfirm ? (
                                        <EyeOff size={18} />
                                    ) : (
                                        <Eye size={18} />
                                    )}
                                </button>
                            </div>

                            <p className="password-hint">
                                Use at least 12 characters.
                            </p>

                            {error && (
                                <div className="auth-error">
                                    {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                className="auth-submit"
                                disabled={loading || !token}
                            >
                                {loading
                                    ? "Updating password..."
                                    : "Reset password"}
                            </button>

                        </form>
                    </>
                )}

            </div>
        </div>
    );
};

export default ResetPassword;