import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import api from "../../services/api";
import { Utensils, ShoppingBag, CheckCircle, Clock, ArrowRight } from "lucide-react";
import Loading from "../../components/common/Loading";
import ErrorState from "../../components/common/ErrorState";
import EmptyState from "../../components/common/EmptyState";
import StatusBadge from "../../components/common/StatusBadge";

export default function HotelDashboard() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/orders/hotel");
      setOrders(res.data?.data || []);
    } catch {
      setError("Unable to load incoming kitchen orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  if (loading) return <Loading message="Loading Kitchen Operations..." />;
  if (error) return <ErrorState title="Kitchen Dashboard Unavailable" message={error} onRetry={fetchOrders} />;

  const pendingCount = orders.filter((o) => o.status === "PENDING" || o.status === "CONFIRMED").length;
  const preparingCount = orders.filter((o) => o.status === "PREPARING" || o.status === "READY").length;
  const completedCount = orders.filter((o) => o.status === "COMPLETED" || o.status === "DELIVERED").length;
  const orderChartData = [
    { status: "Pending", count: pendingCount },
    { status: "Preparing", count: preparingCount },
    { status: "Completed", count: completedCount }
  ];

  return (
    <div className="ns-page-stack">
      <div className="ns-page-head">
        <div>
          <h1 className="ns-page-title">Kitchen & Culinary Operations</h1>
          <p className="ns-page-sub">Manage therapeutic meal preparation, dietary restrictions, and fulfillment status.</p>
        </div>
        <div className="ns-action-row">
          <Link to="/hotel/menu" className="btn btn-primary"><Utensils size={17} /> Culinary Menu</Link>
          <Link to="/hotel/orders" className="btn btn-outline"><ShoppingBag size={17} /> All Orders</Link>
        </div>
      </div>

      <div className="ns-stat-grid">
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Pending Preparation</p><h3 className="ns-stat-value">{pendingCount}</h3></div>
            <div className="ns-stat-icon"><Clock size={22} /></div>
          </div>
          <StatusBadge status="PENDING" size="sm">Queued</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Active in Kitchen</p><h3 className="ns-stat-value">{preparingCount}</h3></div>
            <div className="ns-stat-icon"><Utensils size={22} /></div>
          </div>
          <StatusBadge status="IN_PROGRESS" size="sm">Cooking</StatusBadge>
        </div>
        <div className="ns-card">
          <div className="ns-stat-head">
            <div><p className="ns-page-sub">Fulfilled Orders</p><h3 className="ns-stat-value">{completedCount}</h3></div>
            <div className="ns-stat-icon"><CheckCircle size={22} /></div>
          </div>
          <StatusBadge status="COMPLETED" size="sm">Delivered</StatusBadge>
        </div>
      </div>

      <div className="ns-dash-split">
        <div className="ns-card">
          <h3 style={{ margin: "0 0 1rem 0", fontSize: "1.1rem" }}>Fulfillment Pipeline Distribution</h3>
          <div style={{ width: "100%", height: "220px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={orderChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ns-border)" />
                <XAxis dataKey="status" tick={{ fill: "var(--ns-text-muted)", fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--ns-text-muted)", fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#d97706" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ns-card">
          <div className="ns-card-header">
            <h3 className="ns-card-title"><ShoppingBag size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />Live Patient Orders</h3>
            <Link to="/hotel/orders" className="link">View Queue <ArrowRight size={14} /></Link>
          </div>
          {orders.length === 0 ? (
            <EmptyState title="No Active Culinary Orders" description="Incoming therapeutic meal orders will appear here." />
          ) : (
            <div className="ns-table-wrap">
              <table>
                <thead>
                  <tr><th>Order</th><th>Status</th><th>Amount</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {orders.slice(0, 6).map((order) => (
                    <tr key={order.id}>
                      <td><strong>#{order.id}</strong></td>
                      <td><StatusBadge status={order.status} size="sm" /></td>
                      <td>₹{order.totalAmount != null ? order.totalAmount.toFixed(2) : "0.00"}</td>
                      <td><Link to="/hotel/orders" className="btn btn-outline">Manage</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
