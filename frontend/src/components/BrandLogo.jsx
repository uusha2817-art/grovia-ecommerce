import { ShoppingBasket } from "lucide-react";

export default function BrandLogo({ compact = false }) {
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
      <div
        style={{
          width: compact ? "30px" : "34px",
          height: compact ? "30px" : "34px",
          borderRadius: "10px",
          background: "var(--color-primary)",
          color: "#ffffff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <ShoppingBasket size={compact ? 17 : 19} strokeWidth={2.2} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
        <span
          style={{
            fontFamily: "var(--font-display)",
            fontSize: compact ? "17px" : "19px",
            fontWeight: 800,
            letterSpacing: "-0.4px",
            color: "var(--color-on-surface)",
          }}
        >
          Grovia
        </span>
        {!compact && (
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "10px",
              fontWeight: 700,
              color: "var(--color-primary)",
              letterSpacing: "0.3px",
            }}
          >
            FRESH IN 10 MINS
          </span>
        )}
      </div>
    </div>
  );
}
