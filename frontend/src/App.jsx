
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  useLocation,
  useNavigate
} from "react-router-dom";
import axios from "axios";
import {
  LayoutDashboard,
  ScanSearch,
  History,
  FileText,
  Settings,
  Globe,
  Activity,
  Search,
  Download,
  RefreshCw,
  AlertCircle,
  ArrowUpRight,
  ShieldCheck,
  ExternalLink,
  Menu,
  X,
  ChevronRight
} from "lucide-react";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "/api";

function Sidebar({ closeMenu }) {
  const links = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/new-scan", label: "New Scan", icon: ScanSearch },
    { to: "/history", label: "Scan History", icon: History },
    { to: "/reports", label: "Reports", icon: FileText },
    { to: "/settings", label: "Settings", icon: Settings }
  ];

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><ScanSearch size={25} /></div>
        <div>
          <h2>A11yNova</h2>
          <small>ACCESSIBILITY PLATFORM</small>
        </div>
      </div>

      <p className="menu-title">WORKSPACE</p>

      <nav className="navigation">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={closeMenu}
            className={({ isActive }) =>
              `menu-item ${isActive ? "active" : ""}`
            }
          >
            <Icon size={19} />
            <span>{label}</span>
            <ChevronRight className="nav-arrow" size={16} />
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-bottom-icon"><ShieldCheck size={21} /></div>
        <div>
          <strong>Inclusive Web</strong>
          <small>Accessibility for everyone.</small>
        </div>
      </div>
    </aside>
  );
}

function Layout({ children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <div className={menuOpen ? "sidebar-wrap open" : "sidebar-wrap"}>
        <Sidebar closeMenu={() => setMenuOpen(false)} />
      </div>

      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>

          <div className="topbar-title">
            <span>ACCESSIBILITY WORKSPACE</span>
            <h1>
              {location.pathname === "/" ? "Dashboard" :
                location.pathname === "/new-scan" ? "New Scan" :
                  location.pathname === "/history" ? "Scan History" :
                    location.pathname === "/reports" ? "Reports" : "Settings"}
            </h1>
          </div>

          <div className="system-status">
            <span className="status-dot" />
            System Online
          </div>
        </header>

        <div className="page-content">{children}</div>

        <footer className="footer">
          A11yNova © 2026 · Making the digital world accessible.
        </footer>
      </main>
    </div>
  );
}

function Dashboard({ history }) {
  const navigate = useNavigate();
  const totalIssues = history.reduce(
    (sum, scan) => sum + Number(scan.total_issues || 0), 0
  );
  const averageScore = history.length
    ? Math.round(
      history.reduce(
        (sum, scan) => sum + Number(scan.accessibility_score || 0), 0
      ) / history.length
    )
    : 0;

  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <span className="hero-tag">WEB ACCESSIBILITY CHECKER</span>
          <h2>Build a web that<br />works for <span>everyone.</span></h2>
          <p>
            Discover accessibility barriers, improve user experience
            and make your website more inclusive.
          </p>
          <button className="primary-btn" onClick={() => navigate("/new-scan")}>
            <ScanSearch size={18} /> Start New Scan <ArrowUpRight size={17} />
          </button>
        </div>
        <div className="hero-art">
          <div className="art-circle"><Globe size={76} /></div>
          <div className="art-chip chip-one"><ShieldCheck /> Accessible</div>
          <div className="art-chip chip-two"><Activity /> Smart Analysis</div>
        </div>
      </section>

      <div className="section-title">
        <div>
          <h2>Workspace Overview</h2>
          <p>Your website accessibility activity at a glance.</p>
        </div>
      </div>

      <section className="overview-grid">
        <div className="overview-card">
          <div className="overview-icon blue"><Globe /></div>
          <span>Total Scans</span>
          <h3>{history.length}</h3>
          <small>Websites analyzed</small>
        </div>
        <div className="overview-card">
          <div className="overview-icon purple"><Activity /></div>
          <span>Average Score</span>
          <h3>{averageScore}<small>/100</small></h3>
          <small>Across recorded scans</small>
        </div>
        <div className="overview-card">
          <div className="overview-icon orange"><AlertCircle /></div>
          <span>Issues Found</span>
          <h3>{totalIssues}</h3>
          <small>Issues across all scans</small>
        </div>
        <div className="overview-card">
          <div className="overview-icon green"><ShieldCheck /></div>
          <span>Platform Status</span>
          <h3 className="online-text">Active</h3>
          <small>Ready to analyze websites</small>
        </div>
      </section>

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>Recent Scans</h2>
            <p>Your latest accessibility checks.</p>
          </div>
          <button className="text-btn" onClick={() => navigate("/history")}>
            View All <ArrowUpRight size={16} />
          </button>
        </div>

        <ScanTable history={history.slice(0, 5)} />
      </section>
    </>
  );
}

function NewScan({ onScan, loading, error, report }) {
  const [websiteURL, setWebsiteURL] = useState("");

  const submit = (e) => {
    e.preventDefault();
    onScan(websiteURL);
  };

  return (
    <>
      <section className="page-intro">
        <span className="eyebrow">ANALYZE YOUR WEBSITE</span>
        <h2>Start an accessibility scan</h2>
        <p>Enter a public website URL to identify potential accessibility issues.</p>
      </section>

      <section className="content-card scan-card">
        <div className="scan-heading-icon"><ScanSearch size={27} /></div>
        <h2>Website URL</h2>
        <p>Enter the full website address, including https://</p>

        <form className="new-scan-form" onSubmit={submit}>
          <div className="large-input">
            <Globe size={20} />
            <input
              type="url"
              placeholder="https://example.com"
              value={websiteURL}
              onChange={(e) => setWebsiteURL(e.target.value)}
              required
            />
          </div>
          <button className="primary-btn" type="submit" disabled={loading}>
            {loading ? <><RefreshCw className="spin" /> Scanning...</> :
              <><Search size={18} /> Analyze Website</>}
          </button>
        </form>

        {error && <p className="error-message"><AlertCircle size={17} /> {error}</p>}
      </section>

      {report && (
        <section className="content-card report-result">
          <div className="card-heading">
            <div>
              <span className="eyebrow">SCAN COMPLETED</span>
              <h2>Accessibility results</h2>
            </div>
            <ShieldCheck size={30} color="#168b72" />
          </div>

          <div className="result-score">
            <strong>{report.score}<small>/100</small></strong>
            <span>Accessibility Score</span>
          </div>

          <p className="scanned-url">{report.websiteURL}</p>

          <div className="severity-grid">
            <div><span>Total Issues</span><strong>{report.totalIssues}</strong></div>
            <div><span>Critical</span><strong>{report.summary?.critical || 0}</strong></div>
            <div><span>Serious</span><strong>{report.summary?.serious || 0}</strong></div>
            <div><span>Moderate</span><strong>{report.summary?.moderate || 0}</strong></div>
            <div><span>Minor</span><strong>{report.summary?.minor || 0}</strong></div>
          </div>

          <p className="disclaimer">
            Automated results are indicative and are not an official WCAG
            compliance certification.
          </p>
        </section>
      )}
    </>
  );
}

function ScanTable({ history }) {
  if (!history.length) {
    return <div className="empty-state">
      <FileText size={35} />
      <h3>No scans yet</h3>
      <p>Your completed website scans will appear here.</p>
    </div>;
  }

  return (
    <div className="table-scroll">
      <table className="modern-table">
        <thead>
          <tr>
            <th>WEBSITE</th>
            <th>SCORE</th>
            <th>ISSUES</th>
            <th>DATE</th>
            <th>REPORT</th>
          </tr>
        </thead>
        <tbody>
          {history.map((scan) => (
            <tr key={scan.scan_id}>
              <td><Globe size={16} /> {scan.website_url}</td>
              <td><span className="score-pill">{scan.accessibility_score}/100</span></td>
              <td>{scan.total_issues}</td>
              <td>{new Date(scan.scanned_at).toLocaleDateString()}</td>
              <td>
                <a
                  className="table-action"
                  href={`${API}/scans/${scan.scan_id}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                  title="Download PDF"
                >
                  <Download size={17} />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HistoryPage({ history, refresh }) {
  return (
    <>
      <section className="page-intro">
        <span className="eyebrow">YOUR ACTIVITY</span>
        <h2>Scan History</h2>
        <p>Explore all websites previously analyzed by A11yNova.</p>
      </section>

      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>All Scans</h2>
            <p>{history.length} scan records found</p>
          </div>
          <button className="secondary-btn" onClick={refresh}>
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
        <ScanTable history={history} />
      </section>
    </>
  );
}

function ReportsPage({ history }) {
  return (
    <>
      <section className="page-intro">
        <span className="eyebrow">REPORT CENTER</span>
        <h2>Accessibility Reports</h2>
        <p>Open or download the PDF report for a completed scan.</p>
      </section>
      <section className="content-card">
        <div className="card-heading">
          <div>
            <h2>Available Reports</h2>
            <p>{history.length} reports available</p>
          </div>
        </div>
        <div className="report-list">
          {history.length === 0 ? (
            <div className="empty-state"><FileText size={35} /><h3>No reports available</h3><p>Complete a scan to generate a report.</p></div>
          ) : history.map((scan) => (
            <div className="report-row" key={scan.scan_id}>
              <div className="report-file-icon"><FileText /></div>
              <div className="report-info">
                <strong>{scan.website_url}</strong>
                <small>Scan #{scan.scan_id} · {new Date(scan.scanned_at).toLocaleDateString()}</small>
              </div>
              <a className="secondary-btn" href={`${API}/scans/${scan.scan_id}/pdf`} target="_blank" rel="noreferrer">
                <Download size={16} /> PDF
              </a>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function SettingsPage() {
  return (
    <>
      <section className="page-intro">
        <span className="eyebrow">PREFERENCES</span>
        <h2>Settings</h2>
        <p>Application information and accessibility notes.</p>
      </section>
      <section className="content-card settings-row">
        <div className="settings-icon"><Globe /></div>
        <div>
          <h3>Application</h3>
          <p>A11yNova – Website Accessibility Checker</p>
          <small>React · Node.js · Express · MySQL · Playwright · axe-core</small>
        </div>
      </section>
      <section className="content-card settings-row">
        <div className="settings-icon"><ShieldCheck /></div>
        <div>
          <h3>Accessibility note</h3>
          <p>Automated testing can identify many common barriers, but it cannot verify every aspect of accessibility.</p>
          <small>Manual keyboard and screen-reader testing is also recommended.</small>
        </div>
      </section>
    </>
  );
}

function AppContent() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState(null);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/history`);
      setHistory(response.data.scans || []);
    } catch (err) {
      console.error("History error:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleScan = async (websiteURL) => {
    if (!websiteURL.trim()) {
      setError("Please enter a website URL.");
      return;
    }

    setLoading(true);
    setError("");
    setReport(null);

    try {
      const response = await axios.post(`${API}/scans`, {
        websiteURL: websiteURL.trim()
      });
      setReport(response.data.report);
      await fetchHistory();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to scan website. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard history={history} />} />
        <Route
          path="/new-scan"
          element={
            <NewScan
              onScan={handleScan}
              loading={loading}
              error={error}
              report={report}
            />
          }
        />
        <Route
          path="/history"
          element={<HistoryPage history={history} refresh={fetchHistory} />}
        />
        <Route path="/reports" element={<ReportsPage history={history} />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Dashboard history={history} />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
