import Image from "next/image";
import LoginForm from "@/app/components/LoginForm";

export default function Home() {
  return (
    <main style={{
      minHeight: "100dvh",
      display: "flex",
      backgroundColor: "#F7F9FC",
    }}>
      {/* ── Left Brand Panel ── */}
      <div
        className="login-brand-panel"
        style={{
          flex: "0 0 42%",
          background: "linear-gradient(160deg, #1E3A8A 0%, #2563EB 60%, #3B82F6 100%)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "3rem",
          position: "relative",
          overflow: "hidden",
          gap: "2.5rem",
        }}
      >
        {/* Decorative circles */}
        <div style={{ position: "absolute", top: "-80px", right: "-80px", width: "320px", height: "320px", borderRadius: "50%", background: "rgba(255,255,255,0.05)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: "-80px", left: "-60px", width: "280px", height: "280px", borderRadius: "50%", background: "rgba(255,255,255,0.04)", pointerEvents: "none" }} />

        {/* Logo — no card bg, just the logo itself on the gradient */}
        <div>
          <Image
            src="/logo.png"
            alt="Rapid Systemz"
            width={160}
            height={38}
            style={{ objectFit: "contain", filter: "brightness(0) invert(1)", opacity: 0.9 }}
            priority
          />
        </div>

        {/* Headline + features */}
        <div>
          <h1 style={{
            color: "white",
            fontSize: "2rem",
            fontWeight: "800",
            letterSpacing: "-0.03em",
            lineHeight: "1.2",
            marginBottom: "1rem",
          }}>
            Field Service<br />Management ERP
          </h1>
          <p style={{
            color: "rgba(255,255,255,0.72)",
            fontSize: "0.9375rem",
            lineHeight: "1.65",
            maxWidth: "340px",
            marginBottom: "2rem",
          }}>
            Manage job allocations, track field engineers in real-time, and generate service reports — all in one place.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {[
              { icon: "⚡", label: "Real-time engineer tracking" },
              { icon: "📋", label: "Automated PDF service reports" },
              { icon: "🔒", label: "Role-based access control" },
            ].map((f) => (
              <div key={f.label} style={{
                display: "flex", alignItems: "center", gap: "0.75rem",
                color: "rgba(255,255,255,0.85)",
                fontSize: "0.875rem",
                fontWeight: "500",
              }}>
                <span style={{
                  width: "2rem", height: "2rem",
                  backgroundColor: "rgba(255,255,255,0.12)",
                  borderRadius: "0.5rem",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "0.875rem", flexShrink: 0,
                }}>{f.icon}</span>
                {f.label}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.75rem" }}>
          © 2025 Rapid Systemz. All rights reserved.
        </div>
      </div>

      {/* ── Right Form Panel ── */}
      <div style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        backgroundColor: "#F7F9FC",
      }}>
        <div style={{ width: "100%", maxWidth: "380px" }}>
          {/* Heading */}
          <div style={{ marginBottom: "2rem", textAlign: "center" }}>
            <h2 style={{ margin: "0 0 0.375rem", fontSize: "1.625rem", fontWeight: "800", letterSpacing: "-0.03em", color: "#111827" }}>
              Welcome back
            </h2>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "#6B7280" }}>
              Sign in to your workspace
            </p>
          </div>

          {/* Form Card */}
          <div style={{
            backgroundColor: "white",
            border: "1px solid #E5E7EB",
            borderRadius: "1rem",
            padding: "1.75rem",
            boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
          }}>
            <LoginForm />
          </div>

          <p style={{ marginTop: "1.5rem", textAlign: "center", fontSize: "0.8125rem", color: "#9CA3AF" }}>
            Contact your Administrator to receive login credentials
          </p>
        </div>
      </div>
    </main>
  );
}
