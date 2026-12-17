import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const CATEGORIES = ["OTT", "Cloud", "Music", "Utilities", "Other"];
const CATEGORY_COLORS = ["#7188f5", "#48b89a", "#e7a74f", "#e47e79", "#a58ad6"];
const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: "⌂" },
  { id: "add", label: "Add subscription", icon: "+" },
  { id: "subscriptions", label: "Active subscriptions", icon: "▤" },
  { id: "category", label: "Spend by category", icon: "◉" },
  { id: "trend", label: "Monthly cost trend", icon: "▥" },
];

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function monthlyCost(subscription) {
  return subscription.billingCycle === "Yearly"
    ? subscription.cost / 12
    : subscription.cost;
}

function getErrorMessage(error) {
  return (
    error.response?.data?.errors?.[0]?.msg ||
    error.response?.data?.message ||
    "Something went wrong. Please try again."
  );
}

function SubscriptionForm({ initialValue, onSave, onCancel, saving, error }) {
  const [form, setForm] = useState(
    initialValue || {
      serviceName: "",
      cost: "",
      category: "OTT",
      billingCycle: "Monthly",
      renewalDate: "",
    }
  );

  function updateField(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSave({ ...form, cost: Number(form.cost) });
  }

  return (
    <section className="content-card form-card">
      <div className="card-heading">
        <div>
          <span className="eyebrow">{initialValue ? "UPDATE DETAILS" : "NEW RECURRING BILL"}</span>
          <h2>{initialValue ? "Edit subscription" : "Add a subscription"}</h2>
          <p>Keep the details handy so your upcoming spend stays accurate.</p>
        </div>
      </div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <form className="subscription-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="field-group field-wide">
            <label htmlFor="serviceName">Service name</label>
            <input id="serviceName" name="serviceName" placeholder="e.g. Netflix" value={form.serviceName} onChange={updateField} required />
          </div>
          <div className="field-group">
            <label htmlFor="cost">Cost (₹)</label>
            <div className="input-prefix"><span>₹</span><input id="cost" name="cost" type="number" min="0" step="0.01" placeholder="0.00" value={form.cost} onChange={updateField} required /></div>
          </div>
          <div className="field-group">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" value={form.category} onChange={updateField} required>
              {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </div>
          <div className="field-group">
            <label htmlFor="billingCycle">Billing cycle</label>
            <select id="billingCycle" name="billingCycle" value={form.billingCycle} onChange={updateField}>
              <option>Monthly</option>
              <option>Yearly</option>
            </select>
          </div>
          <div className="field-group">
            <label htmlFor="renewalDate">Next renewal date</label>
            <input id="renewalDate" name="renewalDate" type="date" value={form.renewalDate} onChange={updateField} required />
          </div>
        </div>
        <div className="form-actions">
          {onCancel && <button className="button button-secondary" type="button" onClick={onCancel}>Cancel</button>}
          <button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving..." : initialValue ? "Save changes" : "Add subscription"} <span>→</span></button>
        </div>
      </form>
    </section>
  );
}

function SubscriptionTable({ subscriptions, onEdit, onDelete }) {
  if (!subscriptions.length) {
    return (
      <div className="empty-state">
        <span className="empty-icon">▤</span>
        <h3>No subscriptions yet</h3>
        <p>Add your first recurring bill to start seeing your monthly spend.</p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="subscription-table">
        <thead>
          <tr><th>SERVICE</th><th>CATEGORY</th><th>BILLING</th><th>NEXT RENEWAL</th><th>COST</th><th></th></tr>
        </thead>
        <tbody>
          {subscriptions.map((subscription) => (
            <tr key={subscription._id}>
              <td><span className="service-avatar">{subscription.serviceName.charAt(0).toUpperCase()}</span><strong>{subscription.serviceName}</strong></td>
              <td><span className={`category-badge category-${subscription.category.toLowerCase()}`}>{subscription.category}</span></td>
              <td>{subscription.billingCycle}</td>
              <td>{formatDate(subscription.renewalDate)}</td>
              <td><strong>{currency(subscription.cost)}</strong><span className="table-cycle"> / {subscription.billingCycle === "Yearly" ? "yr" : "mo"}</span></td>
              <td className="table-actions">
                <button className="text-button" type="button" onClick={() => onEdit(subscription)}>Edit</button>
                <button className="text-button danger-text" type="button" onClick={() => onDelete(subscription)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Dashboard() {
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  }, []);
  const [subscriptions, setSubscriptions] = useState([]);
  const [activeView, setActiveView] = useState("overview");
  const [editing, setEditing] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const api = useMemo(
    () =>
      axios.create({
        baseURL: API_URL,
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      }),
    []
  );

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/subscriptions");
      setSubscriptions(response.data);
    } catch (requestError) {
      if (requestError.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.assign("/login");
        return;
      }
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const totals = useMemo(() => {
    const monthly = subscriptions.reduce((sum, item) => sum + monthlyCost(item), 0);
    return { monthly, yearly: monthly * 12 };
  }, [subscriptions]);

  const upcoming = useMemo(
    () =>
      [...subscriptions]
        .sort((a, b) => new Date(a.renewalDate) - new Date(b.renewalDate))
        .slice(0, 4),
    [subscriptions]
  );

  const categoryData = useMemo(
    () =>
      CATEGORIES.map((category) => ({
        name: category,
        value: subscriptions
          .filter((item) => item.category === category)
          .reduce((sum, item) => sum + monthlyCost(item), 0),
      })).filter((item) => item.value > 0),
    [subscriptions]
  );

  const trendData = useMemo(() => {
    const year = new Date().getFullYear();
    return Array.from({ length: 12 }, (_, month) => ({
      month: new Date(year, month, 1).toLocaleDateString("en-IN", { month: "short" }),
      spend: subscriptions.reduce((sum, item) => {
        if (item.billingCycle === "Monthly") return sum + item.cost;
        return new Date(item.renewalDate).getMonth() === month ? sum + item.cost : sum;
      }, 0),
    }));
  }, [subscriptions]);

  const nextRenewal = upcoming[0];

  function startAdd() {
    setEditing(null);
    setError("");
    setActiveView("add");
  }

  function startEdit(subscription) {
    setEditing(subscription);
    setError("");
    setActiveView("add");
  }

  async function saveSubscription(values) {
    setSaving(true);
    setError("");
    try {
      if (editing) {
        await api.put(`/subscriptions/${editing._id}`, values);
        setNotice("Subscription updated.");
      } else {
        await api.post("/subscriptions", values);
        setNotice("Subscription added.");
      }
      setEditing(null);
      setActiveView("subscriptions");
      await loadSubscriptions();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function deleteSubscription(subscription) {
    if (!window.confirm(`Delete ${subscription.serviceName}? This cannot be undone.`)) return;
    setError("");
    try {
      await api.delete(`/subscriptions/${subscription._id}`);
      setNotice(`${subscription.serviceName} was deleted.`);
      await loadSubscriptions();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.assign("/login");
  }

  function switchView(view) {
    setActiveView(view);
    setEditing(null);
    setError("");
    setNotice("");
  }

  const activeLabel = NAV_ITEMS.find((item) => item.id === activeView)?.label || "Overview";
  const initials = (user.name || user.email || "U")
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="sidebar-brand" href="/" onClick={(event) => { event.preventDefault(); switchView("overview"); }}>
          <span className="brand-mark">S</span><span>subscript</span>
        </a>
        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button key={item.id} className={`nav-item ${activeView === item.id ? "active" : ""}`} onClick={() => switchView(item.id)}>
              <span className="nav-icon">{item.icon}</span><span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon">✳</span>
            <strong>A little clarity goes a long way.</strong>
            <span>Keep your recurring bills up to date for the clearest picture.</span>
          </div>
          <div className="sidebar-version">SUBSCRIPTIONS, SIMPLIFIED</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>{activeLabel}</strong></div>
          <div className="profile-wrap">
            <button className="profile-button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
              <span className="avatar">{initials}</span><span className="profile-name">{user.name || "Account"}</span><span className="chevron">⌄</span>
            </button>
            {menuOpen && <div className="profile-menu"><strong>{user.name || "Account"}</strong><span>{user.email}</span><button type="button" onClick={logout}>↪ &nbsp;Log out</button></div>}
          </div>
        </header>

        <div className="page-content">
          {notice && <div className="notice-banner"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss">×</button></div>}
          {error && activeView !== "add" && <div className="form-error page-error" role="alert">{error}</div>}
          {loading && activeView !== "add" ? <div className="loading-state">Loading your subscriptions...</div> : null}

          {!loading && activeView === "overview" && (
            <>
              <div className="page-title-row">
                <div><span className="eyebrow">YOUR FINANCES, AT A GLANCE</span><h1>Good {new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}{user.name ? `, ${user.name.split(" ")[0]}` : ""}.</h1><p>Here’s what’s happening with your recurring bills.</p></div>
                <button className="button button-primary" onClick={startAdd}><span>+</span> Add subscription</button>
              </div>
              <section className="kpi-grid">
                <article className="kpi-card"><div className="kpi-top"><span>MONTHLY BURN RATE</span><span className="kpi-icon purple">↗</span></div><strong>{currency(totals.monthly)}</strong><span className="kpi-note">Normalized monthly spend</span></article>
                <article className="kpi-card"><div className="kpi-top"><span>PROJECTED YEARLY SPEND</span><span className="kpi-icon green">↗</span></div><strong>{currency(totals.yearly)}</strong><span className="kpi-note">Based on your monthly burn rate</span></article>
                <article className="kpi-card"><div className="kpi-top"><span>ACTIVE SUBSCRIPTIONS</span><span className="kpi-icon amber">▤</span></div><strong>{subscriptions.length}</strong><span className="kpi-note">Recurring services tracked</span></article>
                <article className="kpi-card"><div className="kpi-top"><span>NEXT UPCOMING RENEWAL</span><span className="kpi-icon rose">◷</span></div><strong className="renewal-kpi">{nextRenewal ? formatDate(nextRenewal.renewalDate) : "—"}</strong><span className="kpi-note">{nextRenewal ? `${nextRenewal.serviceName} · ${currency(nextRenewal.cost)}` : "No renewals to show"}</span></article>
              </section>
              <section className="content-card upcoming-card">
                <div className="section-heading"><div><h2>Coming up</h2><p>Your next few subscription renewals</p></div><button className="text-button" onClick={() => switchView("subscriptions")}>View all <span>→</span></button></div>
                {upcoming.length ? <div className="upcoming-list">{upcoming.map((item) => <div className="upcoming-row" key={item._id}><span className="service-avatar">{item.serviceName.charAt(0).toUpperCase()}</span><div className="upcoming-service"><strong>{item.serviceName}</strong><span>{item.category} · {item.billingCycle}</span></div><span className="upcoming-date">{formatDate(item.renewalDate)}</span><strong className="upcoming-cost">{currency(item.cost)}</strong></div>)}</div> : <div className="empty-inline">You’re all clear. Add a subscription to see upcoming bills here.</div>}
              </section>
            </>
          )}

          {!loading && activeView === "add" && (
            <div className="page-title-row add-title-row"><div><span className="eyebrow">YOUR SUBSCRIPTIONS</span><h1>{editing ? "Edit subscription" : "Add subscription"}</h1><p>Keep your recurring costs organized and up to date.</p></div></div>
          )}
          {activeView === "add" && <SubscriptionForm key={editing?._id || "new"} initialValue={editing ? { ...editing, renewalDate: new Date(editing.renewalDate).toISOString().slice(0, 10) } : null} onSave={saveSubscription} onCancel={editing ? () => switchView("subscriptions") : null} saving={saving} error={error} />}

          {!loading && activeView === "subscriptions" && (
            <>
              <div className="page-title-row"><div><span className="eyebrow">YOUR RECURRING BILLS</span><h1>Active subscriptions</h1><p>All your services, together in one place.</p></div><button className="button button-primary" onClick={startAdd}><span>+</span> Add subscription</button></div>
              <section className="content-card table-card">
                <div className="section-heading"><div><h2>All subscriptions <span className="count-pill">{subscriptions.length}</span></h2><p>Sorted by the next renewal date</p></div></div>
                <SubscriptionTable subscriptions={subscriptions} onEdit={startEdit} onDelete={deleteSubscription} />
              </section>
            </>
          )}

          {!loading && activeView === "category" && (
            <>
              <div className="page-title-row"><div><span className="eyebrow">WHERE IT GOES</span><h1>Spend by category</h1><p>Your monthly-normalized spend across categories.</p></div></div>
              <section className="content-card chart-card"><div className="section-heading"><div><h2>Monthly spend breakdown</h2><p>Yearly plans are divided into monthly amounts</p></div><span className="chart-total">{currency(totals.monthly)}<small> / month</small></span></div>
                {categoryData.length ? <div className="pie-chart-wrap"><ResponsiveContainer width="100%" height={340}><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={82} outerRadius={125} paddingAngle={4}>{categoryData.map((item) => <Cell key={item.name} fill={CATEGORY_COLORS[CATEGORIES.indexOf(item.name)]} stroke="none" />)}</Pie><Tooltip formatter={(value) => currency(value)} /><Legend verticalAlign="bottom" height={36} /></PieChart></ResponsiveContainer></div> : <div className="empty-state chart-empty"><span className="empty-icon">◉</span><h3>No spend to chart yet</h3><p>Add subscriptions to see your category breakdown.</p></div>}
              </section>
            </>
          )}

          {!loading && activeView === "trend" && (
            <>
              <div className="page-title-row"><div><span className="eyebrow">PLAN AHEAD</span><h1>Monthly cost trend</h1><p>A calendar-year view of your recurring subscription costs.</p></div></div>
              <section className="content-card chart-card"><div className="section-heading"><div><h2>Projected monthly bills</h2><p>Monthly plans repeat each month; yearly plans appear in their renewal month.</p></div><span className="chart-total">{currency(totals.yearly)}<small> / year est.</small></span></div>
                {subscriptions.length ? <div className="bar-chart-wrap"><ResponsiveContainer width="100%" height={360}><BarChart data={trendData} margin={{ top: 16, right: 12, left: 4, bottom: 4 }}><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#8290a4", fontSize: 12 }} /><YAxis axisLine={false} tickLine={false} tick={{ fill: "#8290a4", fontSize: 12 }} tickFormatter={(value) => `₹${value}`} /><Tooltip formatter={(value) => currency(value)} cursor={{ fill: "#f5f7fb" }} /><Bar dataKey="spend" name="Monthly cost" fill="#7188f5" radius={[5, 5, 0, 0]} maxBarSize={38} /></BarChart></ResponsiveContainer></div> : <div className="empty-state chart-empty"><span className="empty-icon">▥</span><h3>No trend to show yet</h3><p>Add subscriptions to see your monthly cost trend.</p></div>}
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
