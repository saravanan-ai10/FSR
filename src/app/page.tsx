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
      <div style={{
        flex: "0 0 45%",
        background: "linear-gradient(145deg, #1E3A8A 0%, #2563EB 55%, #3B82F6 100%)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "3rem",
        position: "relative",
        overflow: "hidden",
      }}
        className="login-brand-panel"
      >
        {/* Decorative circles */}
        <div style={{
          position: "absolute", top: "-80px", right: "-80px",
          width: "300px", height: "300px", borderRadius: "50%",
          background: "rgba(255,255,255,0.05)",
          pointerEvents: "none",
        }} />
        <div style={{
          position: "absolute", bottom: "-60px", left: "-60px",
          width: "250px", height: "250px", borderRadius: "50%",
          background: "rgba(255,255,255,0.04)",
          pointerEvents: "none",
        }} />
        <div style={{
          position: "absolute", top: "50%", left: "-40px",
          width: "180px", height: "180px", borderRadius: "50%",
          background: "rgba(255,255,255,0.03)",
          pointerEvents: "none",
        }} />

        {/* Logo */}
        <div>
          <div style={{
            backgroundColor: "rgba(255,255,255,0.12)",
            backdropFilter: "blur(8px)",
            borderRadius: "0.875rem",
            padding: "0.75rem 1.25rem",
            display: "inline-flex",
            border: "1px solid rgba(255,255,255,0.2)",
          }}>
            <Image src="/logo.png" alt="Rapid Systemz" width={160} height={36} style={{ objectFit: "contain" }} priority />
          </div>
        </div>

        {/* Headline */}
        <div>
          <h1 style={{
            color: "white",
            fontSize: "2.25rem",
            fontWeight: "800",
            letterSpacing: "-0.03em",
            lineHeight: "1.15",
            marginBottom: "1rem",
          }}>
            Field Service<br />Management ERP
          </h1>
          <p style={{
            color: "rgba(255,255,255,0.75)",
            fontSize: "1rem",
            lineHeight: "1.6",
            maxWidth: "360px",
            marginBottom: "2.5rem",
          }}>
            Manage job allocations, track field engineers in real-time, and generate service reports — all in one platform.
          </p>

          {/* Feature pills */}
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
                  fontSize: "0.875rem",
                  flexShrink: 0,
                }}>{f.icon}</span>
                {f.label}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.75rem" }}>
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
        padding: "3rem 2rem",
        backgroundColor: "#F7F9FC",
      }}>
        <div style={{
          width: "100%",
          maxWidth: "400px",
        }}>
          {/* Header */}
          <div style={{ marginBottom: "2.5rem" }}>
            <h2 style={{ margin: "0 0 0.375rem", fontSize: "1.75rem", fontWeight: "800", letterSpacing: "-0.03em", color: "#111827" }}>
              Welcome back
            </h2>
            <p style={{ margin: 0, fontSize: "0.9375rem", color: "#6B7280" }}>
              Sign in to your workspace
            </p>
          </div>

          {/* Form Card */}
          <div style={{
            backgroundColor: "white",
            border: "1px solid #E5E7EB",
            borderRadius: "1rem",
            padding: "2rem",
            boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
          }}>
            <LoginForm />
          </div>

          <p style={{ marginTop: "1.75rem", textAlign: "center", fontSize: "0.8125rem", color: "#9CA3AF" }}>
            Contact your Administrator to receive login credentials
          </p>
        </div>
      </div>
    </main>
  );
}
