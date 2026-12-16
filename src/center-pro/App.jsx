import Population from './Population.jsx';
import { endMemberSession } from "./end-member-session.js";
import LogoutDialog from './LogoutDialog.jsx';
import { AppIcon, NativeAppHeader } from "../NativeAppShell.jsx";
import Audit from './Audit.jsx';
import ManageStaff from './ManageStaff.jsx';
import PreviousScans from "./PreviousScans.jsx";
import NearbyCompanies from "./NearbyCompanies.jsx";
import CenterWorkspace from "../CenterWorkspace.jsx";
import { CenterFaq } from "../CenterPortal.jsx";
import './styles.css';
import './workspace-refinements.css';
import './overview-polish.css';
import './pricing-polish.css';
import './directory-polish.css';
import './settings-polish.css';
import './workspace-chrome.css';
import Icon from "./Icon.jsx";
import { activityLabel, activityCategory, activityDetails } from "./activity.js";
import { useEffect, useLayoutEffect, useState } from "react";
import { api } from "./api.js";
import { useResource } from "./useResource.js";
import { Alert, Drawer, Pagination, WorkspaceSections, dateTime } from "./components.jsx";
import Requests from "./Requests.jsx";
import MyCenter from "./MyCenter.jsx";
import Dashboard from "./Dashboard.jsx";
import Listing from "./Listing.jsx";
import { PricePositionContext, usePricePosition } from "./usePricePosition.js";
import RequestDetails from "./RequestDetails.jsx";
import OwnerPages from "./OwnerPages.jsx";
import {
  SignIn,
  VerifyLink,
  AdminLogin,
  AdminPages,
  Scheduling,
  PatientPage,
  Estimates,
  OwnerExtras,
  Rescue,
} from "./CompletePages.jsx";

const readRoute = () => {
 const hash=location.hash;
 if(hash==="#center-login" || (!hash && location.pathname.replace(/\/+$/, "")==="/center-login"))return "sign-in";
 if(hash==='#center')sessionStorage.setItem('center-pro-mode','center');
 if(hash==='#center-pro/admin-overview'){sessionStorage.setItem('center-pro-mode','admin');return 'overview';}
 return hash.replace(/^#center-pro\/?/, '').replace(/^#center$/, '')||'overview';
};
export default function App() {
  const [session, setSession] = useState(null),
    [centerId, setCenterId] = useState(
      () => sessionStorage.getItem("pro-center") || "",
    ),
    [route, setRoute] = useState(readRoute),
    [menu, setMenu] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [logoutOpen,setLogoutOpen]=useState(false),[logoutError,setLogoutError]=useState("");
  const center = session?.centers.find((c) => String(c.id) === centerId);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [route, centerId]);
  const isPublic = /^(patient|referral)\//.test(route);
  const admin = session?.user?.is_admin;
  function chooseCenter(id) {
    setCenterId(String(id));
    sessionStorage.setItem("pro-center", String(id));
  }
  function navigate(path) {
    location.hash = "center-pro/" + path;
    setRoute(path==='admin-overview'?'overview':path);
    setMenu(false);
  }
  useEffect(() => {
    if (route === "market" && center?.role === "owner") navigate("overview");
  }, [route, center?.role]);
  async function loadSession() {
    setError("");
    try {
      setSession(await api("/session"));
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    loadSession();
  }, []);
  useEffect(() => {
    if (session?.user) void endMemberSession();
  }, [Boolean(session?.user)]);
  useEffect(() => {
    const update = () => {
      setRoute(readRoute());
      setMenu(false);
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    const expired = () => {
      chooseCenter("");
      setMenu(false);
      loadSession();
    };
    window.addEventListener("pro-session-expired", expired);
    return () => window.removeEventListener("pro-session-expired", expired);
  }, []);
  async function devLogin(role) {
    setBusy(true);
    setError("");
    try {
      const value = await api("/development-login", {
        method: "POST",
        body: { role },
      });
      setSession(value);
      chooseCenter("");
      navigate("overview");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function switchWorkspace(mode) {
    sessionStorage.setItem('center-pro-mode',mode);chooseCenter('');setMenu(false);setSession(null);
    navigate(mode==='admin'?'admin-overview':'overview');await loadSession();
  }
  function signOut(){setLogoutError("");setLogoutOpen(true);setMenu(false)}
  async function performSignOut() {
    setBusy(true);
    try {
      await api("/logout", { method: "POST" });
      setLogoutOpen(false);
      chooseCenter("");
      setMenu(false);
      await loadSession();
      navigate("overview");
    } catch (e) {
      setLogoutError(e.message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (session?.user && !session.user.is_admin && session.centers.length === 1 && !center) {
      chooseCenter(session.centers[0].id);
      if (!isPublic) navigate("overview");
    }
  }, [session, center, isPublic]);
  const authed = session?.user;
  const showMenu = (center || admin) && !isPublic;
  const nativeApp = /MySelfPay(?:Android|iOS)\//.test(navigator.userAgent);
  const nativeTitle = /^request\//.test(route) ? "Request details" : ({
    overview: "Home", "my-center": "My center", inbox: "Requests", requests: "Requests", schedule: "Requests",
    staff: "Manage staff", "working-hours": "Working hours", availability: "Working hours",
    "previous-scans": "Scans by ZIP code", "nearby-companies": "Nearby employers", population: "Population",
    pricing: "Hospital comparison", "self-pay-prices": "Self-pay prices", profiles: "Center profiles",
    audit: "Activity log", market: "Price comparison", help: "Help", "sign-in": "Center sign in",
  }[route] || "Center workspace");
  const returnToSession = (value) => {
    setSession(value);
    chooseCenter("");
  };
  const switchCenter = () => {
                  if (session.centers.length === 2) {
                    const next = session.centers.find(c => String(c.id) !== centerId);
                    chooseCenter(next.id);
                    // Detail IDs and role-specific screens belong to the current workspace.
                    if (route.includes("/") || next.role !== center.role) navigate("overview");
                    else window.scrollTo({ top: 0, behavior: "instant" });
                  } else {
                    chooseCenter("");
                  }
                  setMenu(false);
                };
  const canSwitchCenter = showMenu && !admin && session.centers.length > 1;
  return (
    <div className={"center-pro-root" + (/MySelfPay(?:Android|iOS)\//.test(navigator.userAgent) ? " native-center" : "") + (showMenu ? " workspace-layout" : "") + (/^request\/\d+$/.test(route) ? " appointment-layout" : "")}>
      {nativeApp ? (showMenu ? <header className="native-app-header native-workspace-header">
        <button type="button" aria-label="Open navigation" aria-expanded={menu} onClick={()=>setMenu(true)}><AppIcon name="menu" /></button>
        <span className="native-app-title">{nativeTitle}</span>
        {canSwitchCenter && <button type="button" className="navbar-switch-center" aria-label="Switch center" disabled={busy} onClick={switchCenter}><Icon name="switch" /></button>}
        <button type="button" aria-label="Search imaging centers" onClick={()=>{location.hash="search";}}><AppIcon name="search" /></button>
      </header> : <div className="native-app native-center-public-header"><NativeAppHeader account={null} view="center" titleOverride={authed ? nativeTitle : "Center sign in"} busy={busy} onHome={()=>{location.hash="home";}} onSearch={()=>{location.hash="search";}} /></div>) : <header className="site-header">
        <div className="header-brand">
          {showMenu && (
            <button
              className="menu-button"
              aria-label="Open navigation"
              aria-expanded={menu}
              onClick={() => setMenu(true)}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              <span>Menu</span>
            </button>
          )}
          <a className="brand" href="#center-pro/overview">
            <img src="/logo.png" alt="" />
            <span>
              <b>
                MySelf<span>Pay</span>
              </b>
              <small>{showMenu ? "CENTER WORKSPACE" : "by One Smarter, Inc."}</small>
            </span>
          </a>
        </div>
        <div className="header-actions">
          {center && !isPublic ? <span className="navbar-center-name" title={`${center.name} - ${center.role} - ${center.timezone}`}>{center.name}</span> : <a href={admin ? "/admin/" : "#search"} className="text-button">{admin ? "Back to admin" : "Find imaging"}</a>}{admin && session.centers.length>0 && <button onClick={()=>switchWorkspace('center')}>Center workspace</button>}
          {canSwitchCenter && <button type="button" className="navbar-switch-center" disabled={busy} onClick={switchCenter}><Icon name="switch" /> Switch center</button>}
          {showMenu && <button type="button" className="navbar-signout" disabled={busy} onClick={signOut}><Icon name="signout" /> Sign out</button>}
          {!admin && session?.can_admin && <button onClick={()=>switchWorkspace('admin')}>Admin workspace</button>}
        </div>
      </header>}
      {showMenu && (
        <Drawer
          onSignOut={signOut}
          busy={busy}
          open={menu}
          onClose={() => setMenu(false)}
          onNavigate={navigate}
          route={
            route === "rescue" || route.startsWith("request/") || route.startsWith("estimate/")
              ? "requests"
              : ({schedule: "requests", "working-hours": "availability", referrals: "outreach", digest: "overview"}[route] || (route.startsWith("admin-access/") ? "admin-centers" : route))
          }
          role={admin ? "admin" : center.role}
        />
      )}
      <main className="shell">
        {error && (
          <Alert error>
            {error}
            <button onClick={loadSession}><Icon name="refresh" /> Retry connection</button>
          </Alert>
        )}
        {isPublic ? (
          <PatientPage key={route} route={route} />
        ) : !session ? (
          !error && <p role="status">Loading workspace…</p>
        ) : route.startsWith("verify/") ? (
          <VerifyLink
            token={route.split("/")[1]}
            onSession={returnToSession}
            navigate={navigate}
          />
        ) : !authed && session.center_verified ? (
          <section className="panel auth"><h1>Center access needs an assignment</h1><p>Your center email is verified. Ask your MySelfPay administrator to assign owner or staff access in Center workspace.</p><a className="button-link" href="#center-legacy">Open existing listing and inbox settings</a></section>
        ) : !authed ? (
          <SignIn
            session={session}
            onSession={returnToSession}
            devLogin={devLogin}
            busy={busy}
            navigate={navigate}
          />
        ) : admin ? (
          route === "overview" ? (
            <AdminOverview navigate={navigate} />
          ) : (
            <AdminPages
              key={route}
              route={route.startsWith("admin-") ? route : "admin-centers"}
              navigate={navigate}
            />
          )
        ) : !center ? (
          <section className="panel auth">
            <h1>Select your center</h1>
            <p>Choose a center to continue.</p>
            {!session.centers.length ? (
              <Alert>
                Your email is verified, but no center role has been assigned. Ask your MySelfPay administrator to assign owner or staff access.
              </Alert>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const id = new FormData(e.currentTarget).get("center");
                  chooseCenter(id);
                  navigate("overview");
                }}
              >
                <label className="field">
                  Center
                  <select required name="center" defaultValue="">
                    <option disabled value="">
                      Choose a center
                    </option>
                    {session.centers.map((c) => (
                      <option value={c.id} key={c.id}>
                        {c.name} — {c.role}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="primary">Open workspace</button>
              </form>
            )}
          </section>
        ) : (
          <>
            <WorkspaceSections route={route} role={center.role} />
            <div key={center.id + ":" + route}>
              {route === "population" ? <Population center={center} /> : route === "previous-scans" ? <PreviousScans center={center} /> : route === "nearby-companies" ? <NearbyCompanies center={center} /> : center.role === "owner" && route === "self-pay-prices" ? (
                <SelfPayPrices center={center} navigate={navigate} />
              ) : center.role === "owner" && ["my-center", "profiles", "staff", "working-hours", "availability"].includes(route) ? (
                <MyCenter center={center} navigate={navigate} />
              ) : route === "help" ? (
                <section className="panel center-help"><h1>Help</h1><CenterFaq /><a href="/contact">Contact MySelfPay</a></section>
              ) : route === "overview" ? (
                <Overview center={center} navigate={navigate} />
              ) : route === "listing" ? (
                <Listing center={center} navigate={navigate} />
              ) : route === "rescue" ? (
                // Walkthrough E9, O6: the Self-pay links quick action opens the link screen for owners and staff.
                <Rescue center={center} />
              ) : ["inbox", "requests", "schedule", "rescue"].includes(route) ? (
                <Requests center={center} navigate={navigate} />
              ) : /^request\/\d+$/.test(route) ? (
                <RequestDetails
                  center={center}
                  id={route.split("/")[1]}
                  navigate={navigate}
                />
              ) : /^(pricing|outreach)(\/\d+)?$/.test(route) ? (
                <OwnerPages center={center} route={route} navigate={navigate} />
              ) : route === "staff" ? (
                <ManageStaff center={center} />
              ) : route === "audit" ? (
                <Audit center={center} />
              ) : ["working-hours", "availability"].includes(route) ? (
                <Scheduling center={center} route={route} navigate={navigate} />
              ) : /^estimate\/\d+$/.test(route) ? (
                <Estimates
                  center={center}
                  bookingId={route.split("/")[1]}
                  navigate={navigate}
                />
              ) : ["referrals", "digest"].includes(
                  route,
                ) ? (
                <OwnerExtras center={center} route={route} />
              ) : (
                <section className="panel">
                  <h1>Page not found</h1>
                  <button onClick={() => navigate("overview")}>
                    <Icon name="back" /> Back to overview
                  </button>
                </section>
              )}
            </div>
          </>
        )}
      </main>
      <LogoutDialog open={logoutOpen} busy={busy} error={logoutError} onCancel={()=>setLogoutOpen(false)} onConfirm={performSignOut}/>
      <footer className="site-footer">
        <div className="footer-brand">
          <img src="/logo.png" alt="" width="28" height="28" />
          <span>MySelfPay by One Smarter, Inc. &middot; Dayton, Ohio</span>
        </div>
        <nav aria-label="Footer navigation">
          <a href="#faq">FAQ</a>
          <a href="/about">About</a>
          <a href="/contact">Contact</a>
          <a href="/for-imaging-centers">For imaging centers</a>
          
          <a href="/privacy-terms">Terms &amp; Privacy</a>
        </nav>
      </footer>
    </div>
  );
}

// Walkthrough SP2, SP3: the price grid reads the hospital comparison from context.
function SelfPayPrices({ center, navigate }) {
  const position = usePricePosition(center.id);
  return <PricePositionContext.Provider value={{ ...position, navigate }}>
    <CenterWorkspace embedded ownerCenterId={center.id} initialTab="prices" onLogin={()=>navigate("sign-in")} />
  </PricePositionContext.Provider>;
}

function Overview({ center, navigate }) {
  return <Dashboard center={center} navigate={navigate} />;
}
function AdminOverview({ navigate }) {
  return <Dashboard navigate={navigate} />;
}
