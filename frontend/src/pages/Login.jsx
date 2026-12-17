import { useState } from "react";
import axios from "axios";
import { Link, useLocation, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/login`, form);
      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      navigate("/");
    } catch (requestError) {
      setError(
        requestError.response?.data?.errors?.[0]?.msg ||
          requestError.response?.data?.message ||
          "Unable to connect. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-brand-panel">
        <Link className="brand-lockup" to="/login">
          <span className="brand-mark">S</span>
          <span>subscript</span>
        </Link>
        <div className="brand-copy">
          <span className="eyebrow">YOUR MONEY, IN RHYTHM</span>
          <h1>Every bill.<br />Right on time.</h1>
          <p>One calm place to see what you spend, what renews next, and what you can save.</p>
          <div className="feature-list">
            <div><span className="feature-icon">↗</span><span>Know your monthly spend at a glance</span></div>
            <div><span className="feature-icon">◷</span><span>Stay ahead of every renewal</span></div>
            <div><span className="feature-icon">◉</span><span>Find where your money goes</span></div>
          </div>
        </div>
        <span className="brand-footnote">A little more clarity, every month.</span>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <div className="mobile-brand"><span className="brand-mark">S</span> subscript</div>
          <span className="eyebrow">WELCOME BACK</span>
          <h2>Sign in to your account</h2>
          <p className="form-subtitle">Your subscriptions are right where you left them.</p>
          {location.state?.message && <div className="notice-banner">{location.state.message}</div>}
          {error && <div className="form-error" role="alert">{error}</div>}
          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={updateField} required />
            <div className="label-row">
              <label htmlFor="password">Password</label>
            </div>
            <div className="password-field">
              <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" value={form.password} onChange={updateField} required />
              <button type="button" className="show-password" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button>
            </div>
            <button className="button button-primary auth-submit" type="submit" disabled={loading}>{loading ? "Signing in..." : "Sign in"} <span>→</span></button>
          </form>
          <p className="auth-switch">New to Subscript? <Link to="/register">Create an account</Link></p>
        </div>
      </section>
    </main>
  );
}
