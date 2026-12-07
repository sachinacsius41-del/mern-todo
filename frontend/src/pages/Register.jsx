import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    User,
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const Register = () => {
    const navigate = useNavigate();

    const { register } = useAuth();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");

        if (formData.password.length < 12) {
            setError(
                "Password must contain at least 12 characters."
            );
            return;
        }

        if (
            new TextEncoder().encode(formData.password).length > 72
        ) {
            setError("Password is too long.");
            return;
        }

        setLoading(true);

        try {
            await register(formData);

            navigate("/login", {
                replace: true,
                state: {
                    message: "Account created successfully. Please sign in."
                }
            });

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">

                <div className="auth-brand-icon">
                    <User size={26} />
                </div>

                <h1>Create your account</h1>

                <p className="auth-description">
                    Get started and organize your day with TaskFlow.
                </p>

                <form onSubmit={handleSubmit}>

                    <label htmlFor="name">
                        Full name
                    </label>

                    <div className="auth-input-wrapper">
                        <User size={18} />

                        <input
                            id="name"
                            type="text"
                            name="name"
                            placeholder="Your full name"
                            value={formData.name}
                            onChange={handleChange}
                            minLength={2}
                            maxLength={60}
                            required
                        />
                    </div>

                    <label htmlFor="email">
                        Email address
                    </label>

                    <div className="auth-input-wrapper">
                        <Mail size={18} />

                        <input
                            id="email"
                            type="email"
                            name="email"
                            placeholder="you@example.com"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <label htmlFor="password">
                        Password
                    </label>

                    <div className="auth-input-wrapper">
                        <LockKeyhole size={18} />

                        <input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            name="password"
                            placeholder="Create a secure password"
                            value={formData.password}
                            onChange={handleChange}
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
                        disabled={loading}
                    >
                        {loading ? (
                            "Creating account..."
                        ) : (
                            <>
                                Create account
                                <ArrowRight size={18} />
                            </>
                        )}
                    </button>

                </form>

                <p className="auth-footer">
                    Already have an account?{" "}
                    <Link to="/login">Sign in</Link>
                </p>

            </div>
        </div>
    );
};

export default Register;