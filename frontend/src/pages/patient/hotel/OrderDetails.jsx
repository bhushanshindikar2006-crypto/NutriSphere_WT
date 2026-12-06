import {  useState, useEffect  } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin } from "lucide-react";
import { formatCurrency, formatDate } from "../../../utils/formatters";
import OrderStatusBadge from "../../../components/hotel/OrderStatusBadge";
import OrderTimeline from "../../../components/hotel/OrderTimeline";
import api from "../../../services/api";

export default function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const [orderRes, histRes] = await Promise.allSettled([
          api.get(`/orders/${id}`),
          api.get(`/orders/${id}/history`),
        ]);
        if (orderRes.status === "fulfilled") {
          setOrder(orderRes.value.data?.data || orderRes.value.data);
        } else {
          setOrder(null);
          setError("Unable to fetch order details. No order history found for this identifier.");
        }
        if (histRes.status === "fulfilled") {
          const list = histRes.value.data?.data || histRes.value.data || [];
          setHistory(Array.isArray(list) ? list : []);
        }
      } catch (err) {
        console.error("Failed to fetch order details:", err);
        setOrder(null);
        setError("Unable to fetch order details. No order history found for this identifier.");
      } finally {
        setLoading(false);
      }
    };
    if (id) {
      fetchOrder();
    } else {
      setLoading(false);
      setError("No order identifier provided.");
    }
  }, [id]);

  const handleCancelOrder = async () => {
    if (!window.confirm("Are you sure you want to cancel this kitchen order?")) return;
    setCancelError("");
    setCancelling(true);
    try {
      const res = await api.post(`/orders/${id}/cancel`, { notes: "Cancelled by patient" });
      setOrder(res.data?.data || res.data || { ...order, status: "CANCELLED" });
    } catch (err) {
      setCancelError(err.response?.data?.message || "Unable to cancel this order.");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <div className="loading-screen">Loading Order Details...</div>;
  if (!order) return (
    <div style={{ maxWidth: "800px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <button
        onClick={() => navigate("/patient/hotel/orders")}
        className="btn btn-outline"
        style={{ width: "fit-content", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
      >
        <ArrowLeft size={16} /> Back to Orders
      </button>
      <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
        <h4 style={{ margin: "0 0 0.5rem 0", color: "var(--text-main)" }}>
          {error ? "Unable to Fetch Order Details" : "Order Not Found"}
        </h4>
        <p>{error || "No order history found."}</p>
      </div>
    </div>
  );

  return (
    <div style={{ maxWidth: "800px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <button
        onClick={() => navigate("/patient/hotel/orders")}
        className="btn btn-outline"
        style={{ width: "fit-content", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}
      >
        <ArrowLeft size={16} /> Back to Orders
      </button>

      <div className="glass-panel" style={{ padding: "2rem", borderRadius: "var(--radius-lg)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem" }}>
          <div>
            <h2 style={{ margin: "0 0 0.25rem 0" }}>Order #{order.id}</h2>
            <span className="text-muted" style={{ fontSize: "0.85rem" }}>
              Placed on {formatDate(order.createdAt)}
            </span>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        {/* Live Delivery Timeline */}
        <div style={{ margin: "1.5rem 0", padding: "1.5rem", background: "rgba(255, 255, 255, 0.02)", borderRadius: "var(--radius-md)" }}>
          <h4 style={{ margin: "0 0 1rem 0" }}>Delivery Progress</h4>
          <OrderTimeline currentStatus={order.status} />
        </div>

        {/* Items */}
        <div style={{ marginBottom: "1.5rem" }}>
          <h4 style={{ margin: "0 0 0.75rem 0" }}>Items Ordered</h4>
          <div style={{ display: "grid", gap: "0.5rem" }}>
            {order.items?.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "0.75rem 0",
                  borderBottom: "1px solid var(--border-color)",
                  fontSize: "0.9rem",
                }}
              >
                <div>
                  <strong>{item.quantity}x {item.mealName}</strong>
                  {item.calories && (
                    <span className="text-muted" style={{ display: "block", fontSize: "0.75rem" }}>
                      {item.calories} kcal each
                    </span>
                  )}
                </div>
                <span>
                  {formatCurrency(
                    item.totalPrice ?? (item.unitPrice ?? item.price ?? 0) * (item.quantity || 1)
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Delivery Address */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", fontSize: "0.875rem", color: "var(--text-secondary)", marginBottom: "1.5rem" }}>
          <MapPin size={18} color="var(--primary)" style={{ flexShrink: 0, marginTop: "2px" }} />
          <div>
            <strong>Delivery Destination:</strong>
            <p style={{ margin: "0.25rem 0 0 0" }}>{order.deliveryAddress}</p>
            {(order.specialInstructions || order.notes) && (
              <p className="text-muted" style={{ margin: "0.25rem 0 0 0", fontSize: "0.8rem" }}>
                Note: {order.specialInstructions || order.notes}
              </p>
            )}
          </div>
        </div>

        {cancelError && (
          <div role="alert" style={{ background: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#dc2626", padding: "0.75rem 1rem", borderRadius: "8px", marginBottom: "1rem", fontSize: "0.875rem" }}>
            {cancelError}
          </div>
        )}

        {/* Total Price */}
        <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "1.1rem", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <strong style={{ marginRight: "0.75rem" }}>Total Amount</strong>
            <strong style={{ color: "var(--primary)" }}>{formatCurrency(order.totalAmount ?? order.totalPrice ?? 0)}</strong>
          </div>
          {(order.status === "PENDING" || order.status === "CONFIRMED") && (
            <button
              type="button"
              onClick={handleCancelOrder}
              disabled={cancelling}
              className="btn btn-outline"
              style={{ color: "#EF4444", borderColor: "rgba(239, 68, 68, 0.4)" }}
            >
              {cancelling ? "Cancelling..." : "Cancel Order"}
            </button>
          )}
        </div>

        {history.length > 0 && (
          <div style={{ marginTop: "1.25rem", paddingTop: "1rem", borderTop: "1px solid var(--border-color)" }}>
            <h4 style={{ margin: "0 0 0.6rem 0", fontSize: "0.95rem" }}>Order Audit Trail</h4>
            <div style={{ display: "grid", gap: "0.4rem", fontSize: "0.82rem" }}>
              {history.map((h, i) => (
                <div key={h.id || i} style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", color: "var(--text-muted)" }}>
                  <span><strong>{h.newStatus || h.status}</strong>{h.notes ? ` — ${h.notes}` : ""}</span>
                  <span>{h.changedAt ? formatDate(h.changedAt) : ""}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
