import { Play, CheckCircle, FileText } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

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
    .eq("engineer_id", user.id);

  // Fetch jobs this engineer has logs for (in case they were reallocated)
  const { data: logs } = await supabase
    .from("job_logs")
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
    .eq("engineer_id", user.id);

  const jobMap = new Map();

  allocations?.forEach(({ job }: any) => {
    if (job) jobMap.set(job.id, { ...job, isCurrentAllocation: true });
  });

  logs?.forEach(({ job }: any) => {
    if (job && !jobMap.has(job.id)) {
      jobMap.set(job.id, { ...job, isCurrentAllocation: false, isReallocated: true });
    }
  });

  const allJobs = Array.from(jobMap.values()).sort((a, b) => 
    new Date(b.requested_start_time).getTime() - new Date(a.requested_start_time).getTime()
  );

  return (
    <div style={{ paddingBottom: "2rem" }}>
      <header className="responsive-header" style={{ marginBottom: "2rem" }}>
        <div>
          <h1 style={{ margin: 0 }}>My Allocations</h1>
          <p style={{ color: "var(--text-muted)", margin: 0 }}>Welcome back, {profile.full_name}. Here are your assigned tickets:</p>
        </div>
      </header>

      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", maxWidth: "800px" }}>
        {allJobs.length === 0 && (
          <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
            You have no allocated jobs at this time.
          </div>
        )}

        {allJobs.map((job: any) => {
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
                  <h3 style={{ margin: "0 0 0.5rem 0", display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    Ticket #{job.ticket_number}
                    {job.isReallocated && (
                      <span style={{ 
                        fontSize: "0.7rem", 
                        padding: "0.2rem 0.5rem", 
                        backgroundColor: "#fef3c7", 
                        color: "#92400e", 
                        borderRadius: "1rem",
                        fontWeight: "normal",
                        border: "1px solid #fde68a"
                      }}>
                        Rescheduled to other engineer
                      </span>
                    )}
                  </h3>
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

              {isFinished || job.isReallocated ? (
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
