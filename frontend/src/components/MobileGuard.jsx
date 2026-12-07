import { useEffect, useState } from "react";
import { Smartphone, ShoppingBag } from "lucide-react";

function checkIsMobileSupported() {
  if (typeof window === "undefined") return true;

  const width = window.innerWidth;
  const ua = navigator.userAgent || "";
  const isTabletUA =
    /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
    (/Android/i.test(ua) && !/Mobile/i.test(ua));

  if (isTabletUA) return false;
  if (width > 540) return false;

  return true;
}

export default function MobileGuard({ children }) {
  const [isSupported, setIsSupported] = useState(() => checkIsMobileSupported());

  useEffect(() => {
    const handleResize = () => setIsSupported(checkIsMobileSupported());
    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
    };
  }, []);

  if (!isSupported) {
    return (
      <div
        style={{
          minHeight: "100dvh",
          background: "var(--color-surface)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div
          className="g-card"
          style={{
            maxWidth: "400px",
            width: "100%",
            padding: "28px 24px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              background: "var(--color-primary)",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ShoppingBag size={28} />
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 12px",
              borderRadius: "9999px",
              background: "var(--color-secondary-container)",
              color: "var(--color-on-secondary-container)",
            }}
            className="text-label-sm"
          >
            <Smartphone size={14} />
            MOBILE-ONLY EXPERIENCE
          </div>

          <h1 className="text-headline-md" style={{ margin: 0 }}>
            Grovia is built for mobile screens
          </h1>

          <p
            className="text-body-md"
            style={{ margin: 0, color: "var(--color-on-surface-variant)" }}
          >
            Desktop and tablet browsers are not supported. Open Grovia on an
            Android or iPhone mobile browser (or switch to a mobile viewport up
            to 540px wide) to browse groceries and place orders.
          </p>

          <div
            style={{
              width: "100%",
              padding: "12px 14px",
              borderRadius: "12px",
              background: "var(--color-surface-container-low)",
              border: "1px solid var(--color-outline-variant)",
              color: "var(--color-on-surface-variant)",
            }}
            className="text-body-sm"
          >
            Recommended width: 390px – 430px (iPhone / Android)
          </div>
        </div>
      </div>
    );
  }

  return children;
}
