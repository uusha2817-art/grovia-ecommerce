export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div
      className="g-card"
      style={{
        padding: "32px 20px",
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "12px",
      }}
    >
      {Icon && (
        <div
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "9999px",
            background: "var(--color-primary-container)",
            color: "var(--color-primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon size={26} />
        </div>
      )}
      <h2 className="text-headline-sm" style={{ margin: 0 }}>
        {title}
      </h2>
      {description && (
        <p
          className="text-body-md"
          style={{
            margin: 0,
            color: "var(--color-on-surface-variant)",
            maxWidth: "280px",
          }}
        >
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          className="btn-primary"
          onClick={onAction}
          style={{ marginTop: "4px" }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
