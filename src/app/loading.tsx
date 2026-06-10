import Image from "next/image";

export default function Loading() {
  return (
    <div className="loading-overlay">
      <div style={{
        backgroundColor: "white",
        border: "1px solid var(--border-color)",
        borderRadius: "1.25rem",
        padding: "2.5rem 3rem",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "1.5rem",
        boxShadow: "var(--shadow-lg)",
      }}>
        <div style={{
          backgroundColor: "var(--primary)",
          borderRadius: "0.875rem",
          padding: "0.75rem 1.25rem",
          display: "inline-flex",
        }}>
          <Image src="/logo.png" alt="The Intellect" width={120} height={28} style={{ objectFit: "contain" }} priority />
        </div>

        <div className="loading-spinner" />

        <p style={{ color: "var(--text-subtle)", fontSize: "0.875rem", margin: 0 }}>
          Loading your workspace…
        </p>
      </div>
    </div>
  );
}
