import { useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeft,
    Mail,
    Send,
    CheckCircle2,
    LockKeyhole
} from "lucide-react";

import { authAPI } from "../services/api";

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError("");
        setMessage("");

        try {
            const data = await authAPI.forgotPassword(email);

            setMessage(data.message);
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

                <h1>Forgot password?</h1>

                <p className="auth-description">
                    No worries. Enter your registered email
                    address and we'll send you instructions
                    to reset your password.
                </p>

                {message ? (
                    <div className="auth-success">
                        <CheckCircle2 size={20} />
                        <span>{message}</span>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>

                        <label htmlFor="email">
                            Email address
                        </label>

                        <div className="auth-input-wrapper">
                            <Mail size={18} />

                            <input
                                id="email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) =>
                                    setEmail(e.target.value)
                                }
                                required
                            />
                        </div>

                        {error && (
                            <div className="auth-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-submit"
                            disabled={loading}
                        >
                            {loading ? (
                                "Sending..."
                            ) : (
                                <>
                                    Send reset link
                                    <Send size={17} />
                                </>
                            )}
                        </button>

                    </form>
                )}

                <p className="auth-footer">
                    Remember your password?{" "}
                    <Link to="/login">Sign in</Link>
                </p>

            </div>
        </div>
    );
};

export default ForgotPassword;