"use client";

// Inline styles, not Tailwind classes: this replaces the root <html>/<body>
// when the root layout itself fails, so globals.css (and every utility
// class) may not have loaded. Hex values mirror the tokens in globals.css
// (--color-paper, --color-ink, --color-steel, brand blue) — keep in sync by hand.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "0 24px",
          textAlign: "center",
          background: "#f3f5f7",
          color: "#161a1f",
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
        }}
      >
        <p style={{ margin: 0, fontSize: "0.8125rem", fontWeight: 500, color: "#045c80" }}>Error</p>
        <h1 style={{ margin: "20px 0 0", fontSize: "2.25rem", fontWeight: 700 }}>Something went wrong.</h1>
        <p style={{ margin: "16px 0 0", maxWidth: "28rem", color: "#454c55", lineHeight: 1.6 }}>
          Please try again. If the problem continues, email{" "}
          <a href="mailto:info@airtech.com.np" style={{ color: "#045c80" }}>info@airtech.com.np</a> or call{" "}
          <a href="tel:+97714219999" style={{ color: "#045c80" }}>+977-1-4219999</a>.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          style={{
            marginTop: 32,
            padding: "10px 20px",
            minHeight: 44,
            border: "1px solid #161a1f",
            background: "transparent",
            color: "#161a1f",
            font: "inherit",
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
