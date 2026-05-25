import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <div style={{ 
      display: "flex", 
      flexDirection: "column", 
      alignItems: "center", 
      justifyContent: "center", 
      minHeight: "100vh",
      color: "var(--primary)"
    }}>
      <Loader2 size={48} className="animate-spin" style={{ animation: "spin 1s linear infinite" }} />
      <h2 style={{ marginTop: "1rem", color: "var(--text-main)" }}>Loading...</h2>
      
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
