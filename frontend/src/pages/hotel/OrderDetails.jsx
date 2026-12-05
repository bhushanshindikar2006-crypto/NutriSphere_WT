import {  useState, useEffect  } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin } from "lucide-react";
import { formatCurrency, formatDate } from "../../utils/formatters";
import OrderStatusBadge from "../../components/hotel/OrderStatusBadge";
import OrderTimeline from "../../components/hotel/OrderTimeline";
import api from "../../services/api";

export default function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const res = await api.get(`/orders/${id}`);
        setOrder(res.data?.data || res.data);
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

  if (loading) return <div className="loading-screen">Loading Order Details...</div>;
  if (!order) return (
    <div style={{ maxWidth: "800px", margin: "0 auto", display: "grid", gap: "1.5rem" }}>
      <button
        onClick={() => navigate("/hotel/orders")}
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
        onClick={() => navigate("/hotel/orders")}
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
              Patient: <strong>{order.patientName || "Patient"}</strong> • Placed on {formatDate(order.createdAt)}
            </span>
          </div>
          <OrderStatusBadge status={order.status} />
        </div>

        <div style={{ margin: "1.5rem 0", padding: "1.5rem", background: "rgba(255, 255, 255, 0.02)", borderRadius: "var(--radius-md)" }}>
          <h4 style={{ margin: "0 0 1rem 0" }}>Fulfillment Timeline</h4>
          <OrderTimeline currentStatus={order.status} />
        </div>

        <div style={{ marginBottom: "1.5rem" }}>
          <h4 style={{ margin: "0 0 0.75rem 0" }}>Kitchen Order Items</h4>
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

        <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1rem", display: "flex", justifyContent: "space-between", fontSize: "1.1rem" }}>
          <strong>Total Order Value</strong>
          <strong style={{ color: "var(--primary)" }}>{formatCurrency(order.totalPrice || order.totalAmount)}</strong>
        </div>
      </div>
    </div>
  );
}
