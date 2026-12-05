
import Badge from "../common/Badge";

export default function OrderStatusBadge({ status }) {
  const getVariant = () => {
    switch (status) {
      case "DELIVERED":
      case "COMPLETED":
        return "success";
      case "CONFIRMED":
      case "READY":
        return "info";
      case "PENDING":
      case "PREPARING":
        return "warning";
      case "CANCELLED":
        return "danger";
      default:
        return "neutral";
    }
  };

  return <Badge variant={getVariant()}>{status?.replace(/_/g, " ") || "UNKNOWN"}</Badge>;
}
