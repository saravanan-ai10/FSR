import Image from "next/image";
import LoginForm from "@/app/components/LoginForm";

export default function Home() {
  return (
    <main style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
      <div className="glass-panel responsive-card-padding" style={{ width: "100%", maxWidth: "400px", margin: "0 auto", boxSizing: "border-box" }}>
        
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ display: "inline-flex", padding: "1rem", backgroundColor: "var(--primary)", borderRadius: "var(--radius-lg)", marginBottom: "1rem" }}>
            <Image src="/logo.png" alt="Rapid Systemz Logo" width={180} height={40} style={{ objectFit: "contain" }} priority />
          </div>
          <h2>ERP</h2>
          <p>Field Service Management</p>
        </div>

        <LoginForm />

        <div style={{ marginTop: "2rem", textAlign: "center", fontSize: "0.875rem", color: "var(--text-muted)" }}>
          <p>Contact your Admin to receive login credentials.</p>
        </div>

      </div>
    </main>
  );
}
