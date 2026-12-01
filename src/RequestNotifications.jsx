import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { statusLabel } from "./request-status.js";
import { approvedSlotLabel } from "./approved-slot.js";
import "./request-notifications.css";

export const notificationKey = (item) => {
  const value = JSON.stringify([
    item.id,
    item.status,
    item.closed_reason,
    item.approved_slot,
  ]);
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++)
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  return (hash >>> 0).toString(36);
};
function savedReads(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value)
      ? value.filter((key) => typeof key === "string")
      : [];
  } catch {
    return [];
  }
}
export default function RequestNotifications({ accountId, onAll }) {
  const storageKey = `msp-notifications:${accountId}`;
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [read, setRead] = useState(() => savedReads(storageKey));
  const dismissedKey = `${storageKey}:dismissed`;
  const [dismissed, setDismissed] = useState(() => savedReads(dismissedKey));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const root = useRef(null);
  const trigger = useRef(null);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true,
      pending = false;
    async function load() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const result = await api("/notifications");
        if (active) {
          setItems(result.notifications || []);
          setError("");
        }
      } catch {
        if (active) setError("Couldn’t load notifications. Please try again.");
      } finally {
        pending = false;
        if (active) setLoading(false);
      }
    }
    void load();
    const timer = setInterval(load, 60000);
    window.addEventListener("focus", load);
    document.addEventListener("visibilitychange", load);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", load);
      document.removeEventListener("visibilitychange", load);
    };
  }, [accountId, refresh]);
  useEffect(() => {
    if (!open) return;
    const away = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  function markRead(next) {
    const keys = [...new Set([...read, ...next.map(notificationKey)])].slice(
      -200,
    );
    setRead(keys);
    try {
      localStorage.setItem(storageKey, JSON.stringify(keys));
    } catch {
      /* Reading still works when browser storage is unavailable. */
    }
  }
  function clearAll() {
    const keys = [
      ...new Set([...dismissed, ...items.map(notificationKey)]),
    ].slice(-200);
    setDismissed(keys);
    try {
      localStorage.setItem(dismissedKey, JSON.stringify(keys));
    } catch {
      /* Dismiss for this session when storage is unavailable. */
    }
  }
  const visibleItems = items.filter(
    (item) => !dismissed.includes(notificationKey(item)),
  );
  const unread = visibleItems.filter(
    (item) => !read.includes(notificationKey(item)),
  ).length;
  return (
    <div className="request-notifications" ref={root}>
      <button
        type="button"
        ref={trigger}
        className="notification-trigger"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
        aria-expanded={open}
        aria-controls="request-notifications-panel"
        onClick={() => {
          setOpen((value) => !value);
          if (!open) setRefresh((value) => value + 1);
        }}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
        </svg>
        {unread > 0 && (
          <span className="notification-count" aria-hidden="true">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <section
          id="request-notifications-panel"
          className="notification-panel"
          aria-label="Request notifications"
        >
          <div className="notification-heading">
            <div>
              <h2>Notifications</h2>
              <p>Latest request updates</p>
            </div>
            <button
              type="button"
              className="notification-close"
              aria-label="Close notifications"
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
              }}
            >
              ×
            </button>
          </div>
          {visibleItems.length > 0 && !loading && !error && (
            <div className="notification-actions">
              {unread > 0 && (
                <button
                  type="button"
                  className="notification-read"
                  onClick={() => markRead(visibleItems)}
                >
                  Mark all as read
                </button>
              )}
              <button
                type="button"
                className="notification-read"
                onClick={clearAll}
              >
                Clear all
              </button>
            </div>
          )}
          <div className="notification-items">
            {error ? (
              <div className="notification-empty" role="alert">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setRefresh((value) => value + 1);
                  }}
                >
                  Try again
                </button>
              </div>
            ) : loading ? (
              <p className="notification-empty" role="status">
                Loading notifications…
              </p>
            ) : !visibleItems.length ? (
              <div className="notification-empty" role="status">
                <strong>You’re all caught up</strong>
                <p>Your request updates will appear here.</p>
              </div>
            ) : (
              visibleItems.map((item) => (
                <a
                  key={item.id}
                  className={`notification-item${read.includes(notificationKey(item)) ? "" : " is-unread"}`}
                  href={`#request/${encodeURIComponent(item.id)}/${encodeURIComponent(item.tracking_token)}`}
                  onClick={() => {
                    markRead([item]);
                    setOpen(false);
                  }}
                >
                  <span className="notification-dot" aria-hidden="true" />
                  <div>
                    <strong>{statusLabel(item)}</strong>
                    <span>
                      {item.clinic_name} ·{" "}
                      {[item.service, item.exam].filter(Boolean).join(" ")}
                    </span>
                    {item.status === "scheduled" && (
                      <span>{approvedSlotLabel(item.approved_slot)}</span>
                    )}
                    <small>
                      {new Date(item.updated_at * 1000).toLocaleString(
                        undefined,
                        {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        },
                      )}
                    </small>
                  </div>
                </a>
              ))
            )}
          </div>
          <button
            type="button"
            className="notification-all"
            onClick={() => {
              setOpen(false);
              onAll();
            }}
          >
            View all requests <span aria-hidden="true">→</span>
          </button>
        </section>
      )}
    </div>
  );
}
