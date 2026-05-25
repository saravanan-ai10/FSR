import Image from "next/image";
import { ClipboardList, Play, CheckCircle } from "lucide-react";
import LogoutButton from "@/app/components/LogoutButton";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { FileText } from "lucide-react";

export default async function EngineerDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (!profile) {
    await supabase.auth.signOut();
    redirect("/");
  }

  if (profile.role !== "fe" && profile.role !== "intern") {
    redirect("/admin");
  }

  // Fetch jobs allocated to this engineer
  const { data: allocations } = await supabase
    .from("job_allocations")
    .select(`
      job:jobs (
        id,
        ticket_number,
        status,
        description,
        requested_start_time,
        client:clients(name, address, google_map_location)
      )
    `)
    .eq("engineer_id", user.id)
    .order("allocated_at", { ascending: false });

  return (
    <div className="container" style={{ paddingTop: "2rem", paddingBottom: "2rem" }}>
      <header className="responsive-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.5rem" }}>
            <div style={{ backgroundColor: "var(--primary)", padding: "0.5rem 1rem", borderRadius: "var(--radius-md)", display: "flex", alignItems: "center" }}>
              <Image src="/logo.png" alt="Rapid Systemz" width={100} height={22} style={{ objectFit: "contain" }} priority />
            </div>
            <h1 style={{ margin: 0, borderLeft: "2px solid var(--border-color)", paddingLeft: "1rem" }}>My Allocations</h1>
          </div>
          <p style={{ color: "var(--text-muted)", margin: 0 }}>Welcome back, {profile.full_name}.</p>
        </div>
        <div className="responsive-header-actions">
          <LogoutButton />
        </div>
      </header>

      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", maxWidth: "800px" }}>
        {(!allocations || allocations.length === 0) && (
          <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
            You have no allocated jobs at this time.
          </div>
        )}

        {allocations?.map(({ job }: any) => {
          if (!job) return null;
          const isOngoing = job.status === "ongoing";
          const isFinished = job.status === "finished" || job.status === "completed";

          return (
            <div key={job.id} className="glass-panel" style={{ 
              padding: "1.5rem", 
              borderLeft: isOngoing ? "4px solid var(--warning)" : "4px solid transparent"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1.5rem" }}>
                <div>
                  <h3 style={{ margin: "0 0 0.5rem 0" }}>Ticket #{job.ticket_number}</h3>
                  <span style={{ 
                    color: isFinished ? "var(--success)" : isOngoing ? "var(--warning)" : "var(--primary)", 
                    fontWeight: "500", 
                    fontSize: "0.875rem",
                    textTransform: "capitalize"
                  }}>
                    {job.status}
                  </span>
                </div>
                <div style={{ textAlign: "right", color: "var(--text-muted)", fontSize: "0.875rem" }}>
                  <div>Date: {new Date(job.requested_start_time).toLocaleDateString()}</div>
                  <div>Client: {job.client?.name}</div>
                </div>
              </div>

              {job.description && (
                <div style={{ marginBottom: '1.5rem', padding: '1rem', backgroundColor: 'var(--bg-main)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 'bold', marginBottom: '0.5rem' }}>Job Description</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-main)', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
                    {job.description}
                  </div>
                </div>
              )}

              {isFinished ? (
                <Link href={`/engineer/jobs/${job.id}`} className="btn btn-outline" style={{ width: "100%", justifyContent: "center" }}>
                  <FileText size={16} style={{ marginRight: "0.5rem" }} /> View Report
                </Link>
              ) : (
                <Link href={`/engineer/jobs/${job.id}`} className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }}>
                  <Play size={16} style={{ marginRight: "0.5rem" }} /> {isOngoing ? "Resume Activity" : "View Details & Start"}
                </Link>
              )}

              {(job.client?.google_map_location || job.client?.address) && (
                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>Job Location</div>
                  
                  {job.client.address && (
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-main)', lineHeight: '1.4' }}>
                      {job.client.address}
                    </div>
                  )}

                  {job.client.google_map_location && (
                    <div style={{ marginTop: '0.25rem' }}>
                      <a 
                        href={job.client.google_map_location} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="btn btn-outline"
                        style={{ padding: '0.4rem 0.75rem', fontSize: '0.875rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                      >
                        📍 View on Google Maps
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
