export function StatusBadge({ status }) {
  const map = {
    Pending: "badge-neutral",
    Confirmed: "badge-success",
    Processing: "badge-warning",
    Delivered: "badge-success",
    Cancelled: "badge-error",
  };
  const cls = map[status] || "badge-neutral";
  return <span className={`badge-status ${cls}`}>{status}</span>;
}

export function StockBadge({ stock }) {
  if (stock <= 0) {
    return <span className="badge-status badge-error">Out of Stock</span>;
  }
  if (stock <= 5) {
    return (
      <span className="badge-status badge-warning">Only {stock} left</span>
    );
  }
  return <span className="badge-status badge-success">In Stock</span>;
}
