import {resultAction} from './result-actions.js';
import MagicLinkRequest from "./MagicLinkRequest.jsx";
import NearLocationChoice from "./NearLocationChoice.jsx";
import { searchResultCount, startUsage, track } from "./usage.js";
import { HospitalPricesNote } from "./center-pro/DataNotes.jsx";
import { readNativeSearch, saveNativeSearch, pushNativeSearchScreen } from './native-navigation.js';
import { centerStates } from "./center-state-options.js";
import { lazy, Suspense } from 'react';
const CenterProApp = lazy(() => import('./center-pro/App.jsx'));
import { programCHRContext, chrLocation, isCalifornia, isDelaware, isVermont, isAlaska, isPennsylvania, isLouisiana, isMichigan, isHawaii, isColorado, isArkansas, isNewMexico, isIllinois, isIndiana, isAlabama, isKentucky, isNorthDakota, isRhodeIsland, isTennessee, isDistrictOfColumbia, isSouthDakota, isOklahoma, isWisconsin, isMontana, isIowa, isGeorgia, isAmericanSamoa, isConnecticut, isNebraska, isIdaho, isNewJersey, isSouthCarolina, isPuertoRico, isVirginia, isNewHampshire, isWashington, isNewYork, isOregon, isMaine, isArizona, isMississippi, isMassachusetts, isMinnesota, isNevada, isGuam, isVirginIslands, isWyoming, isMaryland, isKansas, isWestVirginia, isMissouri, isUtah, isNorthCarolina, isTexas, isFlorida } from './chr-location.js';
import { useEffect, useMemo, useRef, useState } from "react";
import parse, { attributesToProps, domToReact } from "html-react-parser";
import { api, establishSession, setCsrf } from "./api.js";
import { originalUI } from "./original-ui.js";
import { directoryOffer } from "./directory-offer.js";
import { presentListing, visibleDirectoryData } from "./directory-policy.js";
import { spatialOffers, watchLocation } from "./spatial.js";
import { currentLocationLabel } from "./auto-location.js";
import { StatewideLocationManager } from "./statewide-location.js";
import { predefinedQuestion } from "./chat-questions.js";
import { NativeAppHeader, NativeWelcome, AppIcon } from "./NativeAppShell.jsx";
import "./native-app.css";
import NativeInfoPage, {isNativeInfo} from "./NativeInfoPage.jsx";
import NativeLoading from "./NativeLoading.jsx";
import useNativeKeyboard from './useNativeKeyboard.js';
import {
  filterDirectory,
  sortDirectory,
  directoryCountLine,
} from "./directory-list.js";
import AccountMenu from "./AccountMenu.jsx";
import RequestNotifications from "./RequestNotifications.jsx";
import "./workspace-polish.css";
import "./search-polish.css";
import "./home-polish.css";
import "./facility-polish.css";
import "./public-chrome.css";
import "./member-chrome.css";
import { readLastSearch, saveLastSearch } from "./last-search.js";
import {
  memberLabel,
  readCenterSession,
  writeCenterSession,
} from "./account-menu.js";
import { centerAPI } from "./center-api.js";
import { formatPhone } from "./center-phone.js";
import MemberSidebar, { currentKey } from "./MemberSidebar.jsx";

// Keep secondary routes out of the initial home/search download. Each view
// retains the surrounding navigation while its own module is loading.
function deferredView(load, name = "default") {
  const Component = lazy(() => load().then(module => ({default: module[name]})));
  return function DeferredView(props) {
    return <Suspense fallback={<p role="status" className="deferred-view-loading">Loading…</p>}><Component {...props}/></Suspense>;
  };
}
const CHRIndex = deferredView(() => import("./CHRIndex.jsx"));
const MobileAccount = deferredView(() => import("./MobileAccount.jsx"));
const UserDashboard = deferredView(() => import("./UserDashboard.jsx"));
const AccountInfoPage = deferredView(() => import("./AccountInfoPage.jsx"));
const CenterPortal = deferredView(() => import("./CenterPortal.jsx"));
const CenterFaq = deferredView(() => import("./CenterPortal.jsx"), "CenterFaq");
const OriginalBooking = deferredView(() => import("./OriginalBooking.jsx"));
const OriginalBookingLink = deferredView(() => import("./OriginalBooking.jsx"), "OriginalBookingLink");
const PasswordReset = deferredView(() => import("./PasswordReset.jsx"));

const nativeApp = /MySelfPay(?:Android|iOS)\//.test(globalThis.navigator?.userAgent || "");
// Count visits and listing taps for the member app only (the center portal is a separate route).
startUsage();

const initialState = () => ({
  mod: "",
  body: "",
  contrast: "unknown",
  location: "",
  locationExplicit: false,
  nearToMe: false,
  nearInfoOpen: false,
  budget: 0,
  type: "all",
  mode: "classic",
  selected: [],
  private: true,
  messages: [],
  conversationId: null,
  usage: {},
  chatBlocked: false,
  chatLimitReason: null,
  member: "",
  savedId: null,
  sort: "distance",
  scope: "state",
  radius: 50,
  programs: [],
  programEntries: [],
  nearbyUnpriced: [],
  resultsHeading: "",
  directoryQuery: "",
  directoryPage: 0,
  directoryPriced: false,
  directoryExam: "",
  centerNameQuery: "",
  centerNameDraft: "",
  resultsPage: 0,
  detailsOpen: false,
  searched: false,
  dirty: false,
});
const initialCatalog = { entries: [], offers: [], locations: [] };
const filterNames = [
  "mod",
  "body",
  "contrast",
  "location",
  "budget",
  "type",
  "scope",
  "radius",
  "sort",
  "selected",
];
const payload = (state) =>
  Object.fromEntries(filterNames.map((key) => [key, state[key]]));
const route = () => {
  const path = location.pathname.replace(/\/+$/, "");
  const next = decodeURIComponent(location.hash.slice(1) || (path === "/center-login" ? "center-login" : path === "/center-portal" ? "center" : "home"));
  return next === "center-login" ? "center-pro/sign-in" : next === "faq" ? "home" : next;
};

export function OriginalHTML({ html, onInput, replace, disabled = false }) {
  const options = {
    replace(node) {
      if (node.type !== "tag") return undefined;
      if (replace) {
        const result = replace(node, options);
        if (result !== undefined) return result;
      }
      if (disabled && node.name === "button")
        return (
          <button {...attributesToProps(node.attribs)} disabled>
            {domToReact(node.children, options)}
          </button>
        );
      if (node.name === "option") {
        const props = attributesToProps(node.attribs);
        delete props.selected;
        return <option {...props}>{domToReact(node.children, options)}</option>;
      }
      if (["input", "select", "textarea"].includes(node.name)) {
        const props = attributesToProps(node.attribs);
        props.onChange = onInput || (() => {});
        if (node.name === "select") {
          const selected = node.children.find(
            (child) => child.name === "option" && "selected" in child.attribs,
          );
          if (selected)
            props.value =
              selected.attribs.value ??
              selected.children.map((x) => x.data || "").join("");
        }
        if (node.name === "textarea")
          props.value = node.children.map((x) => x.data || "").join("");
        if (props.defaultValue !== undefined) {
          props.value = props.defaultValue;
          delete props.defaultValue;
        }
        if (props.defaultChecked !== undefined) {
          props.checked = props.defaultChecked;
          delete props.defaultChecked;
        }
        if (node.name === "input" && props.type === "checkbox") {
          props.checked = "checked" in node.attribs;
        }
        if (disabled) props.disabled = true;
        if (node.name === "input") return <input {...props} />;
        return node.name === "select" ? (
          <select {...props}>{domToReact(node.children, options)}</select>
        ) : (
          <textarea {...props} />
        );
      }
      return undefined;
    },
  };
  return parse(html, options);
}

function Dialog({ children, onClose, booking = false, chr = false, compact = false, compare = false, mobileChoice = false, locationChoice = false }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.showModal();
    return () => ref.current?.close();
  }, []);
  return (
    <dialog
      id="modal"
      className={locationChoice ? "near-location-dialog" : mobileChoice ? "native-booking-choice-dialog" : booking ? "booking-flow-dialog" : chr ? "chr-index-dialog" + (compact ? " chr-unavailable-dialog" : "") : compare ? "compare-dialog" : undefined}
      ref={ref}
      aria-labelledby="dialogTitle"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="modal-header row between" hidden={booking}>
        <span className="eyebrow">MYSELFPAY</span>
        <button id="closeModal" aria-label="Close dialog" onClick={onClose}>
          {mobileChoice ? <AppIcon name="close" width="22" height="22" /> : "Close"}
        </button>
      </div>
      <div className="modal-body" id="modalBody" tabIndex={chr ? 0 : undefined} role={chr ? "region" : undefined} aria-label={chr ? "CHR comparison content" : undefined}>
        {children}
      </div>
    </dialog>
  );
}

export default function App() {
  useNativeKeyboard(nativeApp);
  const [savedNativeSearch] = useState(()=>nativeApp ? readNativeSearch() : null);
  const nativeRestored = useRef(false);
  const [pendingBooking, setPendingBooking] = useState(null);
  const [nativeFiltersOpen,setNativeFiltersOpen] = useState(savedNativeSearch?.filtersOpen ?? true);
  const [account, setAccount] = useState(null),
    [state, setState] = useState(() => ({
      ...initialState(),
      ...(savedNativeSearch?.filters || {}),
      mode: route() === "agent" ? "agent" : "classic",
    })),
    [catalog, setCatalog] = useState(initialCatalog),
    [results, setResults] = useState([]);
  const [view, setView] = useState(() =>
      ["directory", "compare"].includes(route()) ? "home" : route(),
    ),
    [dialog, setDialog] = useState(() =>
      ["directory", "compare"].includes(route()) ? { type: route() } : null,
    ),
    [profileZipPrompt, setProfileZipPrompt] = useState(""),
    [toast, setToast] = useState(""),
    [busy, setBusy] = useState(false),
    [catalogReady, setCatalogReady] = useState(false),
    [catalogError, setCatalogError] = useState(""),
    [summary, setSummary] = useState(null),
    [locationsOpen, setLocationsOpen] = useState(false),
    [locationAll, setLocationAll] = useState(false),
    [map, setMap] = useState(null),
    [boot, setBoot] = useState(true);
  const [spatialEnabled, setSpatialEnabled] = useState(false);
  const [spatialSnapshot, setSpatialSnapshot] = useState(null);
  const [spatialManager] = useState(() => new StatewideLocationManager(api));
  const displayResults = useMemo(
    () =>
      (spatialSnapshot ? spatialOffers(spatialSnapshot.records, state) : results).map(item=>presentListing(item)),
    [
      spatialSnapshot,
      results,
      state.mod,
      state.contrast,
      state.budget,
      state.type,
      state.sort,
    ],
  );
  useEffect(() => {
    spatialManager.clear();
    setSpatialEnabled(false);
    setSpatialSnapshot(null);
    setState((old) => ({
      ...old,
      spatialActive: false,
      spatialLoading: false,
      spatialStatus: "",
    }));
  }, [account?.id, spatialManager]);
  useEffect(() => {
    if (!spatialEnabled || !account || view !== "search") return;
    let active = true;
    let stop = () => {};
    const fail = (error) => {
      if (!active) return;
      if (![2, 3].includes(error.code)) setSpatialEnabled(false);
      setState((old) => ({
        ...old,
        spatialLoading: false,
        nearToMe: [2,3].includes(error.code) ? old.nearToMe : false,
        spatialStatus: error.message,
      }));
    };
    stop = watchLocation(async (latitude, longitude) => {
      try {
        const bundle = await spatialManager.update(latitude, longitude);
        if (!active || !bundle) return;
        bundle.currentLocationLabel = await currentLocationLabel(latitude, longitude);
        if (!active) return;
        setSpatialSnapshot(bundle);
        setState((old) => ({
          ...old,
          spatialLoading: false,
          location: bundle.queryLocation,
          spatialStatus:
            bundle.truncated || bundle.offers_truncated
              ? "This area contains more records than one bundle can display. Results are limited; use ZIP or state search for the wider directory."
              : bundle.records.length
                ? `Showing centers across ${bundle.state === "National" ? "the US directory" : bundle.state}. Distances are approximate straight-line miles from your current location.`
                : `No centers are available for ${bundle.state} in the current directory.`,
          resultsPage: bundle.initial ? 0 : old.resultsPage,
        }));
      } catch (error) {
        fail(error);
      }
    }, fail);
    const hide = () => {
      if (document.hidden) setSpatialEnabled(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      active = false;
      stop();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [spatialEnabled, account?.id, view, spatialManager]);
  function stopSpatial() {
    setSpatialEnabled(false);
    setSpatialSnapshot(null);
    spatialManager.clear();
    setState((old) => ({
      ...old,
      spatialActive: false,
      nearToMe: false,
      nearInfoOpen: false,
      spatialStatus: "",
      spatialLoading: false,
      ...(old.location === "Near my location"
        ? { location: "", searched: false }
        : {}),
    }));
  }
  const sequence = useRef(0),
    form = useRef(null);
  useEffect(() => {
    if (!account || account.tenant === "guest") return;
    const root = form.current;
    const header = root?.querySelector("header");
    if (!header) return;
    const measure = () => { const height = `${Math.ceil(header.getBoundingClientRect().height)}px`; root.style.setProperty("--portal-header-height", height); root.style.setProperty("--header-h", height); };
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(header);
    window.addEventListener("resize", measure);
    return () => {observer?.disconnect();window.removeEventListener("resize", measure);root.style.removeProperty("--portal-header-height");root.style.removeProperty("--header-h");};
  }, [view, account?.id, account?.tenant]);

  const allOffers = useMemo(
    () => [
      ...new Map(
        [
          ...catalog.entries.map((entry) => directoryOffer(entry, state)),
          ...(state.nearbyUnpriced || []).map((entry) =>
            directoryOffer(entry, state),
          ),
          ...(state.programEntries || []).map((entry) =>
            directoryOffer(entry, state),
          ),
          ...catalog.offers,
          ...displayResults,
          ...(state.programs || []),
        ].map((o) => [o.id, o]),
      ).values(),
    ],
    [
      catalog,
      displayResults,
      state.programs,
      state.nearbyUnpriced,
      state.programEntries,
      state.mod,
    ],
  );
  const ui = originalUI({
    state: {
      ...state,
      nativeApp,
      nativeFiltersOpen,
      nativeBusy: busy,
      spatialActive: !!spatialSnapshot || spatialEnabled || state.spatialActive,
      spatialEnabled,
      currentLocationLabel: spatialSnapshot?.currentLocationLabel || "",
      member: account ? `${account.tenant} / ${account.name}` : "",
    },
    account,
    DIRECTORY: catalog.entries,
    catalogCounts: catalog,
    offers: allOffers,
    results: displayResults,
    catalogReady,
    catalogError,
    summary,
  });
  function navigate(next) {
    if(nativeApp)saveNativeSearch(stateRef.current,nativeFiltersOpen,viewRef.current==='search'?window.scrollY:searchScroll.current);
    location.hash = next;
  }
  function clear() {
    stopSpatial();
    sequence.current++;
    setCsrf("");
    setAccount(null);
    setProfileZipPrompt("");
    setCatalog(initialCatalog);
    setCatalogReady(false);
    setState(initialState());
    setResults([]);
    setDialog(null);
    setMap(null);
  }
  useEffect(() => {
    if (
      pendingBooking &&
      account &&
      account.tenant !== "guest" &&
      account.booking_eligible &&
      (view === "search" || view.startsWith("facility/"))
    ) {
      setDialog(pendingBooking);
      setPendingBooking(null);
    }
  }, [pendingBooking, account, view]);
  useEffect(() => {
    const chat = document.getElementById("chat");
    if (chat) chat.scrollTop = chat.scrollHeight;
  }, [state.messages, view]);
  function close() {
    if (dialog?.type === "booking-login") setPendingBooking(null);
    setDialog(null);
    if (["directory", "compare"].includes(route()))
      history.replaceState(null, "", `${location.pathname}#${view}`);
  }
  useEffect(() => {
    const change = () => {
      const next = route();
      if (["directory", "compare"].includes(next)) {
        setDialog({ type: next });
        return;
      }
      setView(next);
      if (next === "search") {
        if(nativeApp && history.state?.mspSearchScreen) {
          filtersOpenRef.current=history.state.mspSearchScreen==='filters';
          setNativeFiltersOpen(filtersOpenRef.current);
        } else if(nativeApp && (viewRef.current === "dashboard" || !stateRef.current.searched)) setNativeFiltersOpen(true);
        try {
          sessionStorage.removeItem("msp-back");
        } catch {
          /* storage can be unavailable */
        }
      }
      if (next === "search" && searchScroll.current > 0 && !(nativeApp && history.state?.mspSearchScreen === "filters")) {
        const y = searchScroll.current;
        setTimeout(() => window.scrollTo({ top: y, behavior: "instant" }), 80);
      }
      if (next === "search" && !stateRef.current.searched) {
        const saved = readLastSearch();
        if (saved) void searchRef.current(saved);
      }
      if (next === "search" || next === "agent")
        setState((old) => ({
          ...old,
          mode: next === "agent" ? "agent" : "classic",
        }));
      // A hash change fires both hashchange and popstate. The second event for a route we are already on
      // must not close a dialog that was just reopened, such as the time request after sign-up.
      if (next !== viewRef.current) setDialog(null);
      setMap(null);
      if (!(next === "search" && searchScroll.current > 0 && !(nativeApp && history.state?.mspSearchScreen === "filters")))
        window.scrollTo({ top: 0, behavior: "instant" });
    };
    const rememberScroll = () => {
      if (route() === "search" && (!nativeApp || !filtersOpenRef.current)) searchScroll.current = window.scrollY;
    };
    window.addEventListener("scroll", rememberScroll, { passive: true });
    const expired = () => {
      clear();
      setToast("Your session expired. Start a new search or log in again.");
    };
    window.addEventListener("hashchange", change);
    window.addEventListener("popstate", change);
    window.addEventListener("selfpay:session-expired", expired);
    return () => {
      window.removeEventListener("scroll", rememberScroll);
      window.removeEventListener("hashchange", change);
      window.removeEventListener("popstate", change);
      window.removeEventListener("selfpay:session-expired", expired);
    };
  }, []);
  useEffect(() => {
    if (location.hash !== "#faq") return undefined;
    const timers = [350, 900, 1800].map((ms) => setTimeout(() => document.getElementById("faq")?.scrollIntoView({ behavior: "smooth" }), ms));
    return () => timers.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    let active = true;
    api("/directory-summary")
      .then((value) => {
        if (active) setSummary(value);
      })
      .catch(() => {});
    api("/me")
      .then((value) => {
        if (active) setAccount(value.member);
      })
      .catch((error) => {
        if (active && error.status !== 401 && navigator.onLine !== false) setToast(nativeApp && !error.status ? "Connection unavailable. Connect to the internet and try again." : error.message);
      })
      .finally(() => {
        if (active) setBoot(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!account) return;
    let active = true;
    setCatalogReady(false);
    api("/catalog?metadata=1")
        .then((value) => {
          if (active) {
            setCatalog(visibleDirectoryData(value));
            setCatalogReady(true);
            setCatalogError("");
          }
        })
        .catch((error) => {
          if (active) {
            setCatalogError(error.message);
            if (error.status !== 401) setToast(nativeApp && error.name === "TypeError" ? "Connection unavailable. Check your internet connection and try again." : error.message);
          }
        });
    api("/guest-usage")
      .then((value) => {
        if (active) setState((old) => ({ ...old, usage: value.usage || {} }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [account?.id, account?.tenant]);
  useEffect(()=>{
    if(!nativeApp || boot || nativeRestored.current)return;
    if(!account)return;
    nativeRestored.current=true;
    if(savedNativeSearch?.searched && /^(search|facility\/)/.test(route())) {
      api('/search',payload({...initialState(),...savedNativeSearch.filters})).then(data=>{
        acceptResults(data);
        setNativeFiltersOpen(savedNativeSearch.filtersOpen);
        setState(old=>({...old,resultsPage:savedNativeSearch.filters.resultsPage || 0}));
        searchScroll.current=savedNativeSearch.scroll || 0;
        if(route()==='search')setTimeout(()=>window.scrollTo(0,searchScroll.current),120);
      }).catch(()=>{});
    }
  },[boot,account?.id]);
  useEffect(()=>{
    if(!nativeApp || boot || !nativeRestored.current)return;
    const timer=setTimeout(()=>saveNativeSearch(state,nativeFiltersOpen,view==='search'?window.scrollY:searchScroll.current),250);
    return()=>clearTimeout(timer);
  },[state,nativeFiltersOpen,view,boot]);
  useEffect(()=>{
    if(!nativeApp)return;
    const remember=()=>{if(viewRef.current==='search')saveNativeSearch(stateRef.current,nativeFiltersOpen,window.scrollY);};
    window.addEventListener('pagehide',remember);
    return()=>{window.removeEventListener('pagehide',remember);};
  },[nativeFiltersOpen]);
  const nativeGuestAttempted=useRef(false);
  useEffect(()=>{
    if(!nativeApp || boot || account || nativeGuestAttempted.current || !/^(search|agent|facility\/)/.test(view))return;
    nativeGuestAttempted.current=true;
    void run(async()=>{const value=await establishSession('/guest',{});setAccount(value.member);});
  },[boot,account?.id,view]);
  async function run(action) {
    setToast("");
    setBusy(true);
    try {
      return await action();
    } catch (error) {
      if (error.status !== 401) setToast(error.message);
    } finally {
      setBusy(false);
    }
  }
  function openNativeSearch(service) {
    pushNativeSearchScreen("filters");
    filtersOpenRef.current=true;
    setNativeFiltersOpen(true);
    if(typeof service === "string") setState(old=>({...old,mod:service}));
    void enter();
    window.scrollTo(0,0);
  }
  useEffect(()=>{
    if(!nativeApp) return;
    const closeOverlay=()=>{
      if(view==='search' && state.searched && !nativeFiltersOpen && !history.state?.mspSearchScreen){
        pushNativeSearchScreen('results');history.back();return true;
      }
      if(view==="agent"){setState(old=>({...old,mode:"classic"}));navigate("search");return true;}
      return false;
    };
    window.myselfpayCloseOverlay=closeOverlay;
    return()=>{if(window.myselfpayCloseOverlay===closeOverlay)delete window.myselfpayCloseOverlay;};
  },[nativeFiltersOpen,state.searched,view]);
  async function enter(kind = "search") {
    await run(async () => {
      if (!account) {
        const value = await establishSession("/guest", {});
        setAccount(value.member);
      }
      setState((old) => ({
        ...old,
        mode: kind === "agent" ? "agent" : "classic",
      }));
      navigate(kind === "agent" ? "agent" : "search");
    });
  }
  const searchScroll = useRef(0);
  const filtersOpenRef = useRef(nativeFiltersOpen);
  filtersOpenRef.current=nativeFiltersOpen;
  const viewRef = useRef(view);
  viewRef.current = view;
  const stateRef = useRef(state);
  const searchRef = useRef(null);
  stateRef.current = state;
  searchRef.current = search;
  const isMember = !!account && account.tenant !== "guest";
  const [centerSession, setCenterSession] = useState(readCenterSession);
  const [dashTab, setDashTab] = useState("all");
  const [sideOpen, setSideOpen] = useState(false);
  useEffect(() => {
    const note = (event) => setDashTab(event.detail?.tab || "all");
    window.addEventListener("msp-dashboard-current", note);
    return () => window.removeEventListener("msp-dashboard-current", note);
  }, []);
  useEffect(() => setSideOpen(false), [view]);
  function sidebarGo(key) {
    if (key.startsWith("requests:")) return openDashboard(key.slice(9));
    if (key === "profile") return openDashboard("profile");
    if (key === "search") return navigate("search");
    if (key === "agent") {
      setState((old) => ({ ...old, mode: "agent" }));
      return navigate("agent");
    }
    if (key === "directory") return document.getElementById("directory")?.click();
    if (key === "compare") return document.getElementById("compare")?.click() || setDialog({ type: "compare" });
    if (["faq", "about", "contact", "privacy-terms"].includes(key)) return navigate(`account-${key}`);
    if (key === "signout") return void logout();
  }
  useEffect(() => {
    const sync = () => setCenterSession(readCenterSession());
    window.addEventListener("msp-center-session", sync);
    window.addEventListener("storage", sync);
    if (readCenterSession()) {
      centerAPI("dashboard").catch((error) => {
        if ([401, 403].includes(error.status)) writeCenterSession(null);
      });
    }
    return () => {
      window.removeEventListener("msp-center-session", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    const out = () => centerLogout();
    window.addEventListener("msp-center-signout", out);
    return () => window.removeEventListener("msp-center-signout", out);
  });
  useEffect(() => {
    if (view !== "center" || !centerSession || !isMember) return;
    api("/logout", {}).catch(() => {}).finally(() => clear());
  }, [view, centerSession, isMember]);
  function openDashboard(tab) {
    try {
      sessionStorage.setItem("msp-dashboard-tab", tab);
    } catch {
      /* the dashboard then opens on My requests */
    }
    if (view === "dashboard") window.dispatchEvent(new Event("msp-dashboard-tab"));
    else navigate("dashboard");
  }
  function centerLogout() { setDialog({type:"logout-confirm",center:true}); }
  async function performCenterLogout() {
    await run(async () => {
      try {
        await centerAPI("logout", {});
      } catch (error) {
        if (error.status !== 401) throw error;
      }
      writeCenterSession(null);
      navigate("home");
    });
  }
  function logout() {
    if (account?.tenant === "guest") { void performLogout(); return; }
    setDialog({type:"logout-confirm",center:false});
  }
  async function performLogout() {
    await run(async () => {
      try {
        await api("/logout", {});
      } catch (error) {
        if (error.status !== 401) throw error;
      }
      clear();
      navigate("home");
    });
  }
  function acceptResults(data) {
    data = visibleDirectoryData(data);
    track("search",{exam:data.search?.mod,state:data.resolved_location?.state,count:searchResultCount(data)});
    if(nativeApp) {
      const filters=!!(data.location_suggestions?.length || (data.resolved_location === null && data.search?.location?.toLowerCase() !== "national"));
      pushNativeSearchScreen(filters?'filters':'results');
      filtersOpenRef.current=filters;setNativeFiltersOpen(filters);window.scrollTo(0,0);
    }
    saveLastSearch(data.search);
    setResults(data.offers || []);
    setState((old) => ({
      ...old,
      ...data.search,
      programs: data.programs || [],
      programEntries: data.program_entries || [],
      nearbyUnpriced: data.nearby_unpriced || [],
      resultsHeading: data.results_heading || "",
      programHeading: data.program_heading || "",
      locationSuggestions: data.location_suggestions || [],
      locationUnresolved:
        data.resolved_location === null &&
        !!data.search.location &&
        data.search.location.toLowerCase() !== "national",
      locationNotice: data.location_notice || "",
      resolvedLocation: data.resolved_location || null,
      unlocatedOfferCount: data.unlocated_offer_count || 0,
      noExamPrice: !!data.no_exam_price,
      searched: true,
      resultsPage: 0,
      dirty: false,
    }));
  }
  async function search(override = {}) {
    if (spatialEnabled && !spatialSnapshot && !override.location) {
      setToast(
        "Waiting for your browser location. Results will appear automatically.",
      );
      return;
    }
    if (
      spatialSnapshot &&
      state.location.trim().toLowerCase() ===
        (spatialSnapshot.queryLocation || "").trim().toLowerCase() &&
      (!override.location || override.location === "Near my location")
    ) {
      setState((old) => ({
        ...old,
        ...override,
        resultsPage: 0,
        dirty: false,
      }));
      return;
    }
    if (spatialEnabled || spatialSnapshot || state.spatialActive) stopSpatial();
    const next = { ...state, ...override };
    if (!next.location.trim()) {
      setToast("Enter your ZIP, city or state to continue.");
      return;
    }
    const seq = ++sequence.current;
    await run(async () => {
      const data = await api("/search", payload(next));
      if (seq === sequence.current) acceptResults(data);
    });
  }
  function chooseCurrentLocation() {
    close();stopSpatial();setProfileZipPrompt("");setToast("");
    spatialManager.setAutomaticLocation();
    navigate("search");sequence.current++;setResults([]);
    setState(old=>({...old,location:"",locationExplicit:false,scope:"state",sort:"distance",
      nearToMe:true,nearInfoOpen:false,noExamPrice:false,unlocatedOfferCount:0,mode:"classic",
      programs:[],programEntries:[],nearbyUnpriced:[],locationSuggestions:[],locationUnresolved:false,
      resultsHeading:"",spatialActive:true,spatialLoading:true,spatialStatus:"Waiting for location permission...",
      searched:true,dirty:false,selected:[],resultsPage:0}));
    setSpatialEnabled(true);
  }
  async function chooseSavedZip(member=account) {
    close();stopSpatial();
    const message="Add your ZIP code here to find centers near your saved ZIP.";
    if (!member || member.tenant==="guest") {
      setProfileZipPrompt(message);navigate("login");setToast("Log in to add a ZIP code to My profile.");return;
    }
    const zip=String(member.zip_code||"").trim();
    if (!/^[0-9]{5}$/.test(zip)) {
      setProfileZipPrompt(message);openDashboard("profile");return;
    }
    setProfileZipPrompt("");setToast("");navigate("search");
    const seq=++sequence.current;
    await run(async()=>{
      const data=await api("/search",payload({...state,location:zip,scope:"state",sort:"distance"}));
      if (seq!==sequence.current) return;
      acceptResults(data);
      setState(old=>({...old,nearToMe:true,nearInfoOpen:false,locationExplicit:true,mode:"classic",spatialActive:false,spatialLoading:false,spatialStatus:""}));
    });
  }
  async function talk(message) {
    if (spatialEnabled || spatialSnapshot || state.spatialActive) stopSpatial();
    const question = predefinedQuestion(message);
    if (!question) {
      setToast(
        "Choose one of the predefined questions. Free-text questions are not supported.",
      );
      return;
    }
    setToast("");
    await run(async () => {
      try {
        const data = await api("/agent", {
          message: question,
          search: payload(state),
          conversation_id: state.conversationId,
        });
        acceptResults(data);
        setState((old) => ({
          ...old,
          messages: [
            ...old.messages,
            { role: "user", text: question },
            { role: "assistant", text: data.reply },
          ],
          conversationId: data.conversation_id || old.conversationId,
          usage: data.usage || old.usage,
        }));
      } catch (error) {
        if (error.status === 429)
          setState((old) => ({
            ...old,
            chatBlocked: true,
            chatLimitReason: error.details.reason,
          }));
        throw error;
      }
    });
  }
  function input(event) {
    const element = event.target,
      id = element.id;
    if (element.dataset.select) {
      const selected = element.checked
        ? [...state.selected, element.dataset.select]
        : state.selected.filter((x) => x !== element.dataset.select);
      if (selected.length > 3) return setToast("Compare up to three options.");
      setState((old) => ({ ...old, selected }));
      return;
    }
    if (id === "centerNameSearch") {
      setState(old => ({...old, centerNameDraft: element.value, ...(element.value ? {} : {centerNameQuery: "", resultsPage: 0})}));
      return;
    }
    if (id === "dirSearch") {
      setState((old) => ({
        ...old,
        directoryQuery: element.value,
        directoryPage: 0,
      }));
      return;
    }
    if (id === "dirPriced" || id === "dirExam") {
      setState((old) => ({
        ...old,
        directoryPriced:
          id === "dirPriced" ? element.checked : old.directoryPriced,
        directoryExam: id === "dirExam" ? element.value : old.directoryExam,
        directoryPage: 0,
      }));
      return;
    }
    if (id === "sort") {
      setState((old) => ({ ...old, nearToMe: false }));
      void search({ sort: element.value, nearToMe: false });
      return;
    }
    if (
      [
        "mod",
        "body",
        "contrast",
        "location",
        "type",
        "budget",
        "radius",
      ].includes(id)
    ) {
      if (
        id === "location" &&
        (spatialEnabled || spatialSnapshot || state.spatialActive)
      ) {
        if (spatialSnapshot) {
          setSpatialEnabled(false);
          spatialManager.clear();
        } else stopSpatial();
      }
      let changes = { [id]: element.value };
      if (id === "location") changes.locationExplicit = !!element.value.trim();
      if (id === "budget") {
        if (!/^[0-9]{0,6}$/.test(element.value)) return;
        changes.budget = Number(element.value) || 0;
      }
      if (id === "radius")
        changes = {
          scope: ["state", "city"].includes(element.value)
            ? element.value
            : "radius",
          radius: Number(element.value) || 50,
        };
      setState((old) => ({
        ...old,
        ...changes,
        dirty:
          id === "location"
            ? old.searched || false
            : spatialSnapshot
              ? false
              : old.searched || false,
      }));
      if (id === "location") {
        setLocationsOpen(true);
        setLocationAll(false);
      }
      return;
    }
  }
  async function submit(event) {
    event.preventDefault();
    const target = event.target;
    if (target.id === "centerNameSearchForm") {
      const centerNameQuery = (state.centerNameDraft || "").trim();
      setState(old => ({...old, centerNameQuery, resultsPage: 0}));
      if (!centerNameQuery) return;
      // A direct name lookup must not be restricted to the selected state or GPS area.
      stopSpatial();
      return search({location: "National", locationExplicit: true, nearToMe: false,
        nearInfoOpen: false, centerNameQuery, resultsPage: 0});
    }
    if (target.id === "searchForm") return search();
    if (target.id === "chatForm") {
      const message = target.querySelector("#message").value;
      target.reset();
      return talk(message);
    }

  }
  function click(event) {
    const nativeAction=event.target.closest("[data-native-action]");
    if(nativeAction){event.preventDefault();const action=nativeAction.dataset.nativeAction;if(action==="quick"){setState(old=>({...old,mode:"agent"}));navigate("agent");}if(action==="filters"){pushNativeSearchScreen("filters");filtersOpenRef.current=true;setNativeFiltersOpen(true);}if(action==="close-filters")setNativeFiltersOpen(false);window.scrollTo(0,0);return;}
    if (event.target.closest(".near-info-icon")) {
      event.preventDefault();
      setState(old => ({ ...old, nearInfoOpen: !old.nearInfoOpen }));
      return;
    }
    if (state.nearInfoOpen && !event.target.closest(".near-info"))
      setState(old => ({ ...old, nearInfoOpen: false }));
    if (event.target.closest("#nearToMe")) {
      event.preventDefault();
      if (state.nearToMe) {
        stopSpatial();
        setState(old=>({...old,nearToMe:false,nearInfoOpen:false,sort:"distance",resultsPage:0}));
        if (state.location && state.location!=="Near my location") void search({location:state.location,nearToMe:false,sort:"distance"});
      } else setDialog({type:"near-location"});
      return;
    }
    const pageButton = event.target.closest("[data-results-page]");
    if (pageButton) {
      event.preventDefault();
      setState((old) => ({
        ...old,
        resultsPage: Number(pageButton.dataset.resultsPage),
      }));
      document
        .getElementById("searchNotice")
        ?.scrollIntoView({ block: "start" });
      return;
    }
    const target = event.target.closest("button,a");
    if (!target) return;
    const id = target.id;
    if (id === "closeModal") return;
    if (id === "brandHome") {
      event.preventDefault();
      navigate("home");
      return;
    }
    if (id === "profile") {
      event.preventDefault();
      return account ? logout() : enter();
    }
    if (id === "accountLogin") {
      event.preventDefault();
      navigate("login");
      return;
    }
    if (id === "faqLink" || id === "faqLinkFooter") {
      event.preventDefault();
      if (view === "center" || view === "center-login") {
        setDialog({ type: "center-faq" });
        return;
      }
      const jump = () => document.getElementById("faq")?.scrollIntoView({ behavior: "smooth" });
      if (view !== "home") {
        navigate("home");
        setTimeout(jump, 200);
      } else jump();
      return;
    }
    if (id === "directory" || id === "directoryFooter" || id === "browseDirectory" || id === "leads") {
      event.preventDefault();
      if (catalog.metadata_only || !catalogReady) {
        void run(async () => {
          const value = await api("/catalog");
          setCatalog(visibleDirectoryData(value));
          setCatalogReady(true);
          setCatalogError("");
        });
      }
      setState((old) => ({ ...old, directoryQuery: "", directoryPage: 0 }));
      setDialog({ type: "directory" });
      history.pushState(null, "", "#directory");
      return;
    }
    if (id === "history") {
      event.preventDefault();
      void run(async () => {
        const value = await api("/conversations");
        setDialog({ type: "history", items: value.conversations });
      });
      return;
    }
    if (id === "welcomeCenter") {
      event.preventDefault();
      navigate("center-pro/sign-in");
      return;
    }
    if (
      id === "welcomeBegin" ||
      id === "welcomeAccount" ||
      id === "accountGuest"
    ) {
      event.preventDefault();
      return enter();
    }
    if (target.dataset.journey) {
      event.preventDefault();
      return enter(target.dataset.journey);
    }
    if (id === "classic" || id === "agent") {
      event.preventDefault();
      setState((old) => ({
        ...old,
        mode: id === "agent" ? "agent" : "classic",
      }));
      navigate(id === "agent" ? "agent" : "search");
      return;
    }
    if (id === "sampleSearch") {
      event.preventDefault();
      return search({
        mod: "",
        body: "",
        contrast: "unknown",
        location: "Cincinnati, OH",
        scope: "city",
        budget: 0,
        type: "all",
        selected: [],
      });
    }
    if (id === "widen" || id === "browseNational") {
      event.preventDefault();
      return search({
        location: "National",
        scope: "state",
        mod: "",
        body: "",
        contrast: "unknown",
        budget: 0,
        type: "all",
        selected: [],
      });
    }
    if (id === "locationToggle") {
      event.preventDefault();
      setLocationsOpen((old) => !old);
      setLocationAll(true);
      return;
    }
    if (target.dataset.locationChoice) {
      event.preventDefault();
      if (spatialSnapshot) {
        setSpatialEnabled(false);
        spatialManager.clear();
      } else if (spatialEnabled || state.spatialActive) stopSpatial();
      setState((old) => ({
        ...old,
        location: target.dataset.locationChoice,
        locationExplicit: true,
        scope: "state",
        dirty: old.searched,
      }));
      setLocationsOpen(false);
      return;
    }
    if (target.dataset.city) {
      event.preventDefault();
      return search({ location: target.dataset.city });
    }
    if (id === "editLocation") {
      event.preventDefault();
      document.getElementById("location")?.focus();
      document.getElementById("location")?.scrollIntoView({ block: "center" });
      return;
    }
    if (target.dataset.chr) {
      event.preventDefault();
      const offer = ui.cardOffer(target.dataset.chr) || allOffers.find(item => item.id === target.dataset.chr);
      if (offer) setDialog({type:"chr-index",offer:programCHRContext(offer,spatialSnapshot ? {state:spatialSnapshot.state} : state.resolvedLocation)});
      return;
    }
    if (target.dataset.detail) {
      event.preventDefault();
      navigate("facility/" + encodeURIComponent(target.dataset.detail));
      return;
    }
    if (id === "back") {
      event.preventDefault();
      navigate(state.mode === "agent" ? "agent" : "search");
      return;
    }
    if (id === "compare" || target.dataset.compareDirectory) {
      event.preventDefault();
      setDialog({ type: "compare" });
      history.pushState(null, "", "#compare");
      return;
    }
    if (id === "clearCompare") {
      event.preventDefault();
      setState((old) => ({ ...old, selected: [] }));
      return;
    }
    if (id === "request") {
      event.preventDefault();
      const offer = allOffers.find(
        (x) => x.id === decodeURIComponent(view.slice(9)),
      );
      if (offer) setDialog({ type: "quote", offer });
      return;
    }
    if (target.dataset.appointment) {
      event.preventDefault();
      const entry = [
        ...catalog.entries,
        ...allOffers.map((offer) => offer.entry),
      ].find((x) => x.booking_id === target.dataset.appointment);
      if (entry) {
        const bookingDialog = {
          type: "booking",
          entry,
          offer: allOffers.find(
            (x) => x.id === target.dataset.bookingOffer && !x.directory_only,
          ),
        };
        if (!account || account.tenant === "guest" || !account.booking_eligible) {
          setPendingBooking(bookingDialog);
          setDialog({ type: "booking-login" });
        } else {
          setDialog(bookingDialog);
        }
      }
      return;
    }
    if (target.dataset.mapIndex) {
      event.preventDefault();
      const offer = allOffers.find(
        (x) => x.id === decodeURIComponent(view.slice(9)),
      );
      setMap(offer?.entry.locations?.[Number(target.dataset.mapIndex)]);
      return;
    }
    if (id === "newGuestChat") {
      event.preventDefault();
      setToast("");
      setState((old) => ({
        ...old,
        conversationId: null,
        messages: [],
        chatBlocked: false,
      }));
      return;
    }
    if (target.dataset.starter) {
      event.preventDefault();
      return talk(target.dataset.starter);
    }
    if (id === "voice") {
      event.preventDefault();
      setDialog({ type: "voice" });
      return;
    }
    if (id === "useTranscript") {
      event.preventDefault();
      const text = document.getElementById("transcript").value;
      setDialog(null);
      return talk(text);
    }
    if (id === "dirPrev" || id === "dirNext") {
      event.preventDefault();
      setState((old) => ({
        ...old,
        directoryPage: Math.max(
          0,
          old.directoryPage + (id === "dirPrev" ? -1 : 1),
        ),
      }));
      return;
    }
    if (target.dataset.resume) {
      event.preventDefault();
      const saved = dialog.items.find((x) => x.id === target.dataset.resume);
      setState((old) => ({
        ...old,
        ...saved.search,
        messages: saved.messages || [],
        private: false,
      }));
      close();
      navigate(saved.messages?.length ? "agent" : "search");
      void search(saved.search);
      return;
    }
    if (target.dataset.delete) {
      event.preventDefault();
      void run(async () => {
        await api(
          "/conversations/" + target.dataset.delete,
          undefined,
          "DELETE",
        );
        const value = await api("/conversations");
        setDialog({ type: "history", items: value.conversations });
      });
      return;
    }
  }
  const matches = sortDirectory(
    filterDirectory(catalog.entries, {
      query: state.directoryQuery,
      priced: state.directoryPriced,
      exam: state.directoryExam,
    }),
  );
  const pages = Math.max(1, Math.ceil(matches.length / 10)),
    directoryPage = Math.min(state.directoryPage, pages - 1);
  const choices = [...new Set([...(nativeApp ? centerStates.map(s=>s.name) : []), ...(catalog.locations || [])])].filter(
    (label) =>
      locationAll ||
      !state.location.trim() ||
      label.toLowerCase().includes(state.location.toLowerCase()),
  );
  function replace(node, options) {
    const id = node.attribs.id;
    if (id === "locationPicker")
      return (
        <div
          {...attributesToProps(node.attribs)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setLocationsOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setLocationsOpen(false);
              document.getElementById("location")?.focus();
            } else if (
              event.key === "ArrowDown" &&
              event.target.id === "location"
            ) {
              event.preventDefault();
              setLocationsOpen(true);
              setLocationAll(true);
              requestAnimationFrame(() =>
                document.querySelector("#cityChoices button")?.focus(),
              );
            }
          }}
        >
          {domToReact(node.children, options)}
        </div>
      );
    if (id === "publicCoverage" && summary)
      return (
        <section className="panel" id="publicCoverage" aria-live="polite">
          <p>
            <strong>{summary.listing_count.toLocaleString()}</strong> imaging
            centers and programs listed
            {Number.isFinite(Date.parse(summary.as_of))
              ? " as of " +
                new Date(summary.as_of).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })
              : ""}.
          </p>
        </section>
      );
    if (id === "searchNotice")
      return (
        <div id="searchNotice" role="status">
          {state.dirty
            ? ""
            : /^Distances are approximate straight-line miles\b/.test(
                  state.locationNotice || "",
                ) &&
                !state.budget &&
                !state.body.trim() &&
                state.contrast === "unknown"
              ? ""
              : state.locationNotice
                  ?.replace(
                    "Budget compares the highest price displayed on each center card. Centers without a displayed numeric price are excluded. Confirm the exact exam and final price with the center.",
                    "",
                  )
                  ?.replace(
                    /^Showing indexed imaging centers across the selected state\. Optional filters apply\.\s*/,
                    "",
                  )
                  ?.replace(
                    /^Showing indexed imaging centers across all states\. Exam and price filters still apply; confirm availability and prices directly\.\s*/,
                    "",
                  )
                  ?.replace(
                    /Directory-only centers need matching exam or contrast information to appear; unverified matches are excluded\.\s*/g,
                    "",
                  )}
        </div>
      );
    if (id === "locationSuggestions")
      return (
        <div id="locationSuggestions" role="status" aria-live="polite">
          {state.locationSuggestions?.length > 0 && (
            <>
              <p className="small">
                <strong>Which location did you mean?</strong> Choose a city and
                state to find the nearest offers.
              </p>
              {state.locationSuggestions.map((label) => (
                <button type="button" key={label} data-city={label}>
                  {label}
                </button>
              ))}
            </>
          )}
        </div>
      );
    if (id === "cityChoices")
      return (
        <div
          id="cityChoices"
          hidden={!locationsOpen || choices.length === 0}
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            zIndex: 20,
            maxHeight: 260,
            overflowY: "auto",
            background: "white",
            border: "1px solid #b9cbd4",
            borderRadius: 8,
            padding: 6,
            boxShadow: "0 4px 12px #0002",
          }}
        >
          {choices.length ? (
            choices.map((label) => (
              <button
                type="button"
                data-location-choice={label}
                key={label}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  margin: 0,
                  border: 0,
                }}
              >
                {label}
              </button>
            ))
          ) : null}
        </div>
      );
    if (id === "locationToggle")
      return (
        <button
          type="button"
          id="locationToggle"
          aria-label="Show all location options"
          aria-expanded={locationsOpen}
          aria-controls="cityChoices"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      );
    if (id === "dirRows")
      return (
        <div id="dirRows">
          <OriginalHTML
            html={ui.directoryRows(
              matches.slice(directoryPage * 10, directoryPage * 10 + 10),
            )}
            onInput={input}
          />
        </div>
      );
    if (id === "dirCount")
      return (
        <p id="dirCount" role="status">
          {directoryCountLine(matches.length, directoryPage)}
        </p>
      );
    if (id === "dirPrev" || id === "dirNext")
      return pages <= 1 ? null : (
        <button
          type="button"
          id={id}
          disabled={
            id === "dirPrev" ? directoryPage === 0 : directoryPage >= pages - 1
          }
        >
          {id === "dirPrev" ? "Previous" : "Next"}
        </button>
      );
    if (id === "dirPriced")
      return (
        <input
          type="checkbox"
          id="dirPriced"
          checked={state.directoryPriced}
          onChange={input}
        />
      );
    if (id === "dirExam")
      return (
        <select id="dirExam" value={state.directoryExam} onChange={input}>
          <option value="">MRI or CT</option>
          <option value="MRI">MRI</option>
          <option value="CT">CT</option>
        </select>
      );
    if (id === "centerNameSearch") return <input type="search" id="centerNameSearch" placeholder="Search center name" aria-label="Search by center name across all states" autoComplete="off" value={state.centerNameDraft ?? state.centerNameQuery ?? ""} onChange={input} />;
    if (id === "dirSearch")
      return (
        <input
          id="dirSearch"
          placeholder="e.g. Dayton, OH"
          value={state.directoryQuery}
          onChange={input}
        />
      );
    if (id === "facilityMapCanvas" && map) {
      const bbox = [
        map.longitude - 0.04,
        map.latitude - 0.025,
        map.longitude + 0.04,
        map.latitude + 0.025,
      ];
      return (
        <div id="facilityMapCanvas" aria-live="polite">
          <iframe
            title={`Map reference for ${map.city}, ${map.state}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            src={
              "https://www.openstreetmap.org/export/embed.html?bbox=" +
              encodeURIComponent(bbox.join(",")) +
              "&layer=mapnik&marker=" +
              encodeURIComponent(map.latitude + "," + map.longitude)
            }
          />
        </div>
      );
    }
    if (
      node.name === "button" &&
      ((busy && !resultAction(node.attribs)) ||
        (state.dirty && id === "compare"))
    )
      return (
        <button {...attributesToProps(node.attribs)} disabled>
          {domToReact(node.children, options)}
        </button>
      );
    return undefined;
  }
  let markup;
  if (view === "login" || view === "signup")
    markup = ui.auth(view === "signup");
  else if (view.startsWith("facility/") && account)
    markup = ui.detail(view.slice(9));
  else if ((view === "search" || view === "agent") && (account || nativeApp))
    markup = ui.search();
  else markup = ui.home();
  let dialogHTML = "";
  if (dialog?.type === "directory") dialogHTML = ui.directory();
  if (dialog?.type === "compare") dialogHTML = ui.compare();
  if (dialog?.type === "quote") dialogHTML = ui.request(dialog.offer);
  if (dialog?.type === "voice") dialogHTML = ui.voice();
  if (dialog?.type === "history")
    dialogHTML =
      "<h2>Saved conversations and searches</h2>" +
      dialog.items
        .map(
          (item) =>
            `<div class="lead"><strong>${ui.esc(item.title)}</strong><p class="small">Expires ${new Date(item.expires).toLocaleDateString()}</p><button data-resume="${ui.esc(item.id)}">Continue</button> <button data-delete="${ui.esc(item.id)}">Delete</button></div>`,
        )
        .join("");
  dialogHTML = dialogHTML.replace("<h2>", '<h2 id="dialogTitle">');
  const linkedBooking = /^(booking|request|clinic)\//.test(view);
  const memberFrame =
    isMember && !nativeApp && !["center", "center-login", "login", "signup", "reset-password", "home"].includes(view) && !/^(booking|clinic)\//.test(view);
  if (view === "center" || view.startsWith("center-pro/")) return <Suspense fallback={<p role="status" style={{padding:24}}>Loading center workspace…</p>}><CenterProApp /></Suspense>;
  return (
    <div onClick={click} onSubmit={submit} ref={form} className={"app-root " + (!nativeApp && !memberFrame ? "public-web-nav " : "") + (view.startsWith("facility/") && !nativeApp ? "public-facility " : "") + (view === "home" && !nativeApp ? "public-home " : "") + ((view === "search" || view === "agent") && !nativeApp ? "public-search " : "") + (nativeApp ? "native-app " : memberFrame ? "member-workspace " : "") + (view === "center" ? "center-dashboard-active" : view === "dashboard" && account && account.tenant !== "guest" ? "dashboard-active" : linkedBooking ? "booking-link-layout" : "")}>
      {nativeApp ? <NativeAppHeader account={account} view={view} busy={busy||boot} onSearch={()=>openNativeSearch()} onHome={()=>navigate("home")} onDirectory={()=>setDialog({type:"directory"})} onSignOut={logout} onRequests={()=>openDashboard("all")} onProfile={()=>openDashboard("profile")} dashboardTab={dashTab}/> : (
      <header className="site-header">
        {(memberFrame || (view === "center" && centerSession)) && <button type="button" className="side-toggle" aria-label="Open menu" aria-expanded={sideOpen} onClick={()=>view === "center" ? window.dispatchEvent(new Event("msp-side-toggle")) : setSideOpen(o=>!o)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>}
        <a
          className="brand"
          id="brandHome"
          href="/"
          aria-label="MySelfPay by One Smarter, Inc. homepage"
        >
          <img
            className="brand-logo"
            src="/logo.png"
            alt=""
            width="44"
            height="44"
          />
          <span className="brand-text">
            <span className="brand-name">
              MySelf<span>Pay</span>
            </span>
            <span className="brand-by">by One Smarter, Inc.</span>
          </span>
        </a>
        <nav>
          <a className="center-door app-store-link" href="https://play.google.com/store/apps/details?id=com.onesmarter.myselfpay" target="_blank" rel="noopener noreferrer">Google Play</a>
          <span className="app-store-soon">App Store: coming soon</span>
          <a className="nav-centers" href="/for-imaging-centers" hidden={isMember}>For imaging centers</a>
          <button id="faqLink" type="button" hidden={isMember || (view === "center" && !!centerSession)}>FAQ</button>
          <button id="history" hidden>
            Saved conversations
          </button>
          <button
            id="accountLogin"
            hidden={!!account && account.tenant !== "guest"}
          >
            Log in
          </button>
          {isMember && <RequestNotifications key={account.id} accountId={account.id} onAll={() => openDashboard("all")} />}
          {isMember && (
            <AccountMenu
              initial={memberLabel(account).initial}
              label={memberLabel(account).text}
              busy={busy || boot}
              items={[
                { label: "My requests", onSelect: () => openDashboard("all") },
                { label: "Profile", onSelect: () => openDashboard("profile") },
                { label: "Sign out", onSelect: logout },
              ]}
            />
          )}
          {!isMember && centerSession && (
            <AccountMenu
              initial={(centerSession.name || "C")[0].toUpperCase()}
              label={centerSession.name}
              busy={busy || boot}
              items={[
                { label: "Center dashboard", onSelect: () => navigate("center") },
                { label: "Sign out", onSelect: centerLogout },
              ]}
            />
          )}
          <button id="profile" hidden={!account || isMember} disabled={busy || boot}
            aria-label={account?.tenant === "guest" ? "Sign out of guest session" : undefined}
            title={account?.tenant === "guest" ? "Sign out of guest session" : undefined}
            className={account?.tenant === "guest" ? "guest-signout" : undefined}>
            {account?.tenant === "guest" ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></svg> : account ? "Sign out" : "Sign in as guest"}
          </button>
        </nav>
      </header>
      )}

      <div className={memberFrame ? "member-frame" : "plain-frame"}>
        {memberFrame && sideOpen && <div className="side-scrim" onClick={()=>setSideOpen(false)}/>}
      {memberFrame && <MemberSidebar initials={memberLabel(account).initial} name={String(account.name || "").trim().split(/\s+/)[0] || memberLabel(account).text} detail={account.phone ? formatPhone(account.phone) : "Personal account"} current={currentKey(view, dashTab)} onGo={sidebarGo} open={sideOpen} onClose={()=>setSideOpen(false)}/>}
      <main className={"shell" + (view.startsWith("account-") ? " account-info-shell" : view === "center" ? " center-shell" : view === "dashboard" && account && account.tenant !== "guest" ? " dashboard-shell" : view === "search" && state.searched ? " results-shell" : "")} id="app">
        {account?.setup_required && view !== "login" && view !== "signup" && <p className="panel" role="status">Complete your account setup to request a time. <a href="#login">Verify your mobile number</a></p>}
        {view === "reset-password" ? <PasswordReset onReset={clear}/> : (view === "login" || view === "signup") ? <MobileAccount key={view} signup={view === "signup"} facility={pendingBooking?.entry?.name} account={account} onDone={async member=>{setAccount(member);if(profileZipPrompt){await chooseSavedZip(member);return;}if(nativeApp){setNativeFiltersOpen(true);setState(old=>({...old,mode:"classic",location:member.zip_code||old.location}));}navigate("search");setToast("You are signed in.");if(!nativeApp && member.zip_code && !pendingBooking) await search({...initialState(),location:member.zip_code,sort:"distance"});}}/> : ["account-faq", "account-about", "account-contact", "account-privacy-terms"].includes(view) ? <AccountInfoPage page={view.slice(8)}/> : nativeApp && isNativeInfo(view) ? <NativeInfoPage route={view} onBack={()=>navigate(account ? "search" : "home")}/> : view === "center-legacy" ? <CenterPortal onLogin={()=>navigate("center-pro/sign-in")}/> : nativeApp && view === "home" ? <NativeWelcome onCenterLogin={()=>navigate("center-pro/sign-in")} onStart={openNativeSearch} busy={busy||boot} member={account&&account.tenant!=="guest"}/> : view === "dashboard" ? <UserDashboard key={account?.id || "guest"} account={account} onDeleted={()=>{clear();navigate("home");setToast("Your account has been deleted.");}} zipPrompt={profileZipPrompt} onAccountChanged={done=>{setAccount(old=>({...old,...done}));if(done.zip_code)setProfileZipPrompt("");}} /> : linkedBooking ? (
          <OriginalBookingLink route={view} ui={ui} />
        ) : nativeApp && !account && (view === "search" || view === "agent" || view.startsWith("facility/")) ? (
          <section className="native-session-notice" role="status">
            <h1>{boot || busy ? "Opening search…" : "Connect to continue"}</h1>
            <p>{boot || busy ? "Please wait while we connect to MySelfPay." : "An internet connection is required to load current centers and prices."}</p>
            {!boot && !busy && <button type="button" onClick={()=>void enter()}>Try again</button>}
          </section>
        ) : (
          <OriginalHTML html={markup} onInput={input} replace={replace} />
        )}
      </main>
      </div>
      {nativeApp && account && (view==="search"||view==="agent") && !nativeFiltersOpen && state.mode!=="agent" && !dialog && <button type="button" className="native-chat-fab" aria-label="Quick Searches" onClick={()=>{setState(old=>({...old,mode:"agent"}));navigate("agent");window.scrollTo(0,0);}}><AppIcon name="chat"/><span>Quick Searches</span></button>}
      {nativeApp && <NativeLoading waiting={view === "search" && state.spatialLoading}/> }
      {!nativeApp && !isMember && <footer className="site-footer">
        <span className="footer-brand">
          <img src="/logo.png" alt="" width="28" height="28" />
          MySelfPay by One Smarter, Inc. Dayton, Ohio
        </span>
        <span className="footer-links">
          <button id="faqLinkFooter" type="button" className="link-button">FAQ</button>
          {isMember && <button id="directoryFooter" type="button" className="footer-phone-only link-button">Directory</button>}
          <a href="/about">About</a>
          <a href="/contact">Contact</a>
          <a href="/for-imaging-centers">For imaging centers</a>
          
          <a href="/privacy-terms">Terms &amp; Privacy</a>
        </span>
      </footer>}
      {dialog && (
        <Dialog onClose={close} locationChoice={dialog.type === "near-location"} mobileChoice={nativeApp && dialog.type === "booking-login"} compare={dialog.type === "compare"} booking={dialog.type === "booking"} chr={dialog.type === "chr-index"} compact={dialog.type === "chr-index" && !chrLocation(dialog.offer).ohio && !isCalifornia(dialog.offer) && !isDelaware(dialog.offer) && !isVermont(dialog.offer) && !isAlaska(dialog.offer) && !isPennsylvania(dialog.offer) && !isLouisiana(dialog.offer) && !isMichigan(dialog.offer) && !isHawaii(dialog.offer) && !isColorado(dialog.offer) && !isArkansas(dialog.offer) && !isNewMexico(dialog.offer) && !isIllinois(dialog.offer) && !isIndiana(dialog.offer) && !isAlabama(dialog.offer) && !isKentucky(dialog.offer) && !isNorthDakota(dialog.offer) && !isRhodeIsland(dialog.offer) && !isTennessee(dialog.offer) && !isDistrictOfColumbia(dialog.offer) && !isSouthDakota(dialog.offer) && !isOklahoma(dialog.offer) && !isWisconsin(dialog.offer) && !isMontana(dialog.offer) && !isIowa(dialog.offer) && !isGeorgia(dialog.offer) && !isAmericanSamoa(dialog.offer) && !isConnecticut(dialog.offer) && !isNebraska(dialog.offer) && !isIdaho(dialog.offer) && !isNewJersey(dialog.offer) && !isSouthCarolina(dialog.offer) && !isPuertoRico(dialog.offer) && !isVirginia(dialog.offer) && !isNewHampshire(dialog.offer) && !isWashington(dialog.offer) && !isNewYork(dialog.offer) && !isOregon(dialog.offer) && !isMaine(dialog.offer) && !isArizona(dialog.offer) && !isMississippi(dialog.offer) && !isMassachusetts(dialog.offer) && !isMinnesota(dialog.offer) && !isNevada(dialog.offer) && !isGuam(dialog.offer) && !isVirginIslands(dialog.offer) && !isWyoming(dialog.offer) && !isMaryland(dialog.offer) && !isKansas(dialog.offer) && !isWestVirginia(dialog.offer) && !isMissouri(dialog.offer) && !isUtah(dialog.offer) && !isNorthCarolina(dialog.offer) && !isTexas(dialog.offer) && !isFlorida(dialog.offer)}>
          {dialog.type === "logout-confirm" ? <section className="logout-confirm">
            <h2 id="dialogTitle">Log out?</h2>
            <p>Are you sure you want to log out?</p>
            <div className="actions"><button type="button" onClick={close}>Cancel</button><button type="button" className="danger" disabled={busy} onClick={()=>{const center=dialog.center;close();void (center?performCenterLogout():performLogout());}}>Log out</button></div>
          </section> : dialog.type === "near-location" ? <NearLocationChoice zip={/^[0-9]{5}$/.test(account?.zip_code||"")?account.zip_code:""} onCurrent={chooseCurrentLocation} onSaved={()=>void chooseSavedZip()} onEdit={()=>{close();stopSpatial();setProfileZipPrompt("Update your ZIP code here.");openDashboard("profile");}} onCancel={close}/> : dialog.type === "chr-index" ? <><CHRIndex offer={dialog.offer}/><HospitalPricesNote center={false}/></> : dialog.type === "booking-login" ? <section className="booking-account-choice">
            <h2 id="dialogTitle">{nativeApp ? "Request a time" : pendingBooking?.entry?.name ? `Request a time at ${pendingBooking.entry.name}` : "Request a time"}</h2>
            {nativeApp && pendingBooking?.entry?.name && <p className="booking-choice-center">{pendingBooking.entry.name}</p>}
            <p>Enter your mobile number and we text you a code. No password.</p>
            {!nativeApp && pendingBooking?.entry?.name && <p className="booking-choice-note">The center will confirm your appointment time.</p>}
            <div className="actions">
              <button className="primary" onClick={()=>navigate("signup")}>Continue with my phone</button>
              <button className="text-link" onClick={close}>Cancel</button>
            </div>
            <MagicLinkRequest listing={pendingBooking?.entry?.booking_id}/>
          </section> : dialog.type === "center-faq" ? <CenterFaq /> : dialog.type === "booking" ? (
            <OriginalBooking
              entry={dialog.entry}
              account={account}
              offer={dialog.offer}
              search={state}
              ui={ui}
              onClose={close}
              notify={setToast}
              onRequirePhone={()=>{
                setAccount(old=>old ? {...old,booking_eligible:false} : old);
                setPendingBooking(dialog);
                setDialog({type:"booking-login"});
              }}
            />
          ) : (
            <OriginalHTML html={dialogHTML} onInput={input} replace={replace} />
          )}
        </Dialog>
      )}
      <div
        id="toast"
        className={"toast" + (toast ? "" : " hidden")}
        role="status"
      >
        {toast}
      </div>
    </div>
  );
}
