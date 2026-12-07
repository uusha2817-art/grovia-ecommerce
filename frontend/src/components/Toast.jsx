export default function Toast({ message }) {
  if (!message) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        bottom: "84px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 70,
        maxWidth: "calc(100% - 32px)",
        width: "fit-content",
        background: "var(--color-dark-charcoal)",
        color: "#ffffff",
        padding: "10px 16px",
        borderRadius: "12px",
        boxShadow: "0 8px 24px rgba(20, 31, 0, 0.24)",
        animation: "sheetSlideUp 220ms cubic-bezier(0.2, 0, 0, 1)",
      }}
      className="text-label-md"
    >
      {message}
    </div>
  );
}
