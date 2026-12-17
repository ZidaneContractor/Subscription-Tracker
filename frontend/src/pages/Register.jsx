import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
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
      await axios.post(`${API_URL}/auth/register`, form);
      navigate("/login", { state: { message: "Account created. Sign in to get started." } });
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
        <Link className="brand-lockup" to="/register">
          <span className="brand-mark">S</span>
          <span>subscript</span>
        </Link>
        <div className="brand-copy">
          <span className="eyebrow">A FRESH START</span>
          <h1>Spend with<br />more intention.</h1>
          <p>Bring all your recurring bills together and make room for the things that matter.</p>
          <div className="feature-list">
            <div><span className="feature-icon">↗</span><span>One clear view of your subscriptions</span></div>
            <div><span className="feature-icon">◷</span><span>Renewal dates without surprises</span></div>
            <div><span className="feature-icon">◉</span><span>Simple insights into your spending</span></div>
          </div>
        </div>
        <span className="brand-footnote">A little more clarity, every month.</span>
      </section>
      <section className="auth-form-panel">
        <div className="auth-form-wrap">
          <div className="mobile-brand"><span className="brand-mark">S</span> subscript</div>
          <span className="eyebrow">GET STARTED</span>
          <h2>Create your account</h2>
          <p className="form-subtitle">It takes less than a minute to get organized.</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          <form onSubmit={handleSubmit}>
            <label htmlFor="name">Your name</label>
            <input id="name" name="name" type="text" autoComplete="name" placeholder="Alex Morgan" value={form.name} onChange={updateField} required />
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={updateField} required />
            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="At least 6 characters" minLength={6} value={form.password} onChange={updateField} required />
              <button type="button" className="show-password" onClick={() => setShowPassword(!showPassword)}>{showPassword ? "Hide" : "Show"}</button>
            </div>
            <button className="button button-primary auth-submit" type="submit" disabled={loading}>{loading ? "Creating account..." : "Create account"} <span>→</span></button>
          </form>
          <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
