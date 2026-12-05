import { useContext, useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import NotificationCard from "../../components/notifications/NotificationCard";
import { notificationService } from "../../services/notificationService";

import { NotificationContext } from "../../context/NotificationContext";

export default function Notifications() {
  const { fetchNotifications } = (function useSafeNotifCtx() {
    // Allow page to render cleanly even in isolated route tests
    try { return useContext(NotificationContext) || {}; } catch (_e) { return {}; }
  })();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadNotifications = async () => {
      try {
        const res = await notificationService.getMyNotifications();
        const data = Array.isArray(res) ? res : (res?.data?.data || res?.data || res?.content || []);
        if (!cancelled) {
          setNotifications(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch (_err) {
        if (!cancelled) {
          setNotifications([]);
          setError("Unable to load notifications. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadNotifications();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true, read: true } : n))
      );
      if (fetchNotifications) fetchNotifications();
    } catch (_err) {
      setError("Unable to mark the notification as read.");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, read: true })));
      if (fetchNotifications) fetchNotifications();
    } catch (_err) {
      setError("Unable to mark notifications as read.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (fetchNotifications) fetchNotifications();
    } catch (_err) {
      setError("Unable to delete the notification.");
    }
  };

  const unreadCount = notifications.filter((n) => !(n.isRead || n.read)).length;

  if (loading) return <div className="loading-screen">Loading Notifications...</div>;

  return (
    <div style={{ maxWidth: "850px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.5rem", margin: 0 }}>
            <Bell size={22} color="var(--primary)" /> Notifications &amp; Clinical Alerts
          </h2>
          <p className="text-muted" style={{ margin: "0.25rem 0 0 0" }}>
            {unreadCount > 0 ? `${unreadCount} unread notification(s)` : "You are all caught up."}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="btn btn-outline"
            style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
          >
            <CheckCheck size={16} /> Mark All Read
          </button>
        )}
      </div>

      {error && (
        <div
          style={{
            padding: "0.85rem 1rem",
            borderRadius: "var(--radius-md)",
            background: "rgba(239, 68, 68, 0.1)",
            color: "#b91c1c",
            border: "1px solid rgba(239, 68, 68, 0.25)",
          }}
        >
          {error}
        </div>
      )}

      {notifications.length === 0 ? (
        <div className="glass-panel" style={{ padding: "2.5rem", textAlign: "center", color: "var(--text-muted)", borderRadius: "var(--radius-lg)" }}>
          No notifications found.
        </div>
      ) : (
        <div style={{ display: "grid", gap: "0.85rem" }}>
          {notifications.map((n) => (
            <NotificationCard
              key={n.id}
              notification={n}
              onMarkRead={handleMarkRead}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
