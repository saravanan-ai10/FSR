import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock, Building, CheckCircle, Play, User } from "lucide-react";

export default async function EngineerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || (profile.role !== "admin" && profile.role !== "owner")) {
    redirect("/engineer");
  }

  const resolvedParams = await params;
  const engineerId = resolvedParams.id;

  // Fetch engineer details
  const { data: engineer } = await supabase
    .from("profiles")
    .select("full_name, email, role")
    .eq("id", engineerId)
    .single();

  if (!engineer) {
    return (
      <div className="container" style={{ paddingTop: "2rem", textAlign: "center" }}>
        <h1>Engineer not found</h1>
        <Link href="/admin/engineers" className="btn btn-outline" style={{ display: "inline-block", marginTop: "1rem" }}>Back to Tracking</Link>
      </div>
    );
  }

  // Fetch job history for this engineer
  const { data: history } = await supabase
    .from("job_allocations")
    .select(`
      job:jobs (
        id,
        ticket_number,
        status,
        requested_start_time,
        client:clients(name)
      )
    `)
    .eq("engineer_id", engineerId)
    .order("allocated_at", { ascending: false });

  return (
    <div style={{ paddingBottom: "4rem" }}>
      <header className="responsive-header">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link href="/admin/engineers" className="btn btn-outline" style={{ padding: "0.5rem" }}>
            <ArrowLeft size={18} />
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div style={{ padding: "0.5rem", backgroundColor: "rgba(79, 70, 229, 0.08)", borderRadius: "50%", border: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <User size={24} color="var(--primary)" />
            </div>
            <div>
              <h1 style={{ margin: 0 }}>{engineer.full_name}</h1>
              <span style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>{engineer.email}</span>
            </div>
          </div>
        </div>
      </header>

      <h2>Job History</h2>
      
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem", maxWidth: "800px" }}>
        {(!history || history.length === 0) && (
          <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
            No jobs have been allocated to this engineer yet.
          </div>
        )}

        {history?.map(({ job }: any) => {
          if (!job) return null;
          const isOngoing = job.status === "ongoing";
          const isFinished = job.status === "finished" || job.status === "completed";
          const isScheduled = job.status === "scheduled";

          return (
            <Link href={`/admin/jobs/${job.id}`} key={job.id} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="glass-panel responsive-flex-stack" style={{ 
                padding: "1.5rem", 
                transition: "all 0.2s ease-in-out",
                cursor: "pointer",
                borderLeft: isFinished ? "4px solid var(--success)" : isOngoing ? "4px solid var(--warning)" : "4px solid var(--primary)",
              }}>
                <div>
                  <h3 style={{ margin: "0 0 0.5rem 0", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    Ticket #{job.ticket_number}
                    {isFinished && <CheckCircle size={16} color="var(--success)" />}
                    {isOngoing && <Play size={16} color="var(--warning)" />}
                    {isScheduled && <Clock size={16} color="var(--primary)" />}
                  </h3>
                  <div style={{ display: "flex", gap: "1.5rem", color: "var(--text-muted)", fontSize: "0.875rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <Building size={14} />
                      {job.client?.name}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <Clock size={14} />
                      {new Date(job.requested_start_time).toLocaleDateString()}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <span style={{ 
                    padding: "0.25rem 0.5rem", 
                    backgroundColor: isScheduled ? "var(--primary-glow)" : isOngoing ? "rgba(245, 158, 11, 0.1)" : "rgba(16, 185, 129, 0.1)", 
                    color: isScheduled ? "var(--primary)" : isOngoing ? "var(--warning)" : "var(--success)",
                    borderRadius: "var(--radius-sm)", 
                    fontSize: "0.75rem",
                    fontWeight: "500",
                    textTransform: "capitalize"
                  }}>
                    {job.status}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
