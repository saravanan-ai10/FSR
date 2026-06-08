import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock, Building, CheckCircle, Play, User, XCircle } from "lucide-react";
import { formatSGTDate } from "@/utils/timezone";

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

  // Fetch current allocations for this engineer
  const { data: allocations } = await supabase
    .from("job_allocations")
    .select(`
      job:jobs (
        id,
        ticket_number,
        status,
        requested_start_time,
        client_name
      )
    `)
    .eq("engineer_id", engineerId);

  // Fetch jobs where this engineer has execution logs (rescheduled or past allocations)
  const { data: logs } = await supabase
    .from("job_logs")
    .select(`
      job:jobs (
        id,
        ticket_number,
        status,
        requested_start_time,
        client_name
      )
    `)
    .eq("engineer_id", engineerId);

  const jobMap = new Map();
  allocations?.forEach(({ job }: any) => {
    if (job) jobMap.set(job.id, { ...job, isReallocated: false });
  });

  logs?.forEach(({ job }: any) => {
    if (job && !jobMap.has(job.id)) {
      jobMap.set(job.id, { ...job, isReallocated: true });
    }
  });

  const history = Array.from(jobMap.values()).sort((a, b) => 
    new Date(b.requested_start_time).getTime() - new Date(a.requested_start_time).getTime()
  );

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

        {history?.map((job: any) => {
          if (!job) return null;
          const status = job.status?.toLowerCase();
          
          let statusColor = { bg: 'var(--primary-glow)', text: 'var(--primary)', border: 'rgba(37, 99, 235, 0.3)', borderLeft: '4px solid var(--primary)' };
          let StatusIcon = Clock;
          let iconColor = 'var(--primary)';

          if (status === 'completed') {
            statusColor = { bg: 'rgba(16, 185, 129, 0.1)', text: 'var(--success)', border: 'rgba(16, 185, 129, 0.3)', borderLeft: '4px solid var(--success)' };
            StatusIcon = CheckCircle;
            iconColor = 'var(--success)';
          } else if (status === 'finished') {
            statusColor = { bg: 'rgba(139, 92, 246, 0.1)', text: '#6D28D9', border: 'rgba(139, 92, 246, 0.3)', borderLeft: '4px solid #8B5CF6' };
            StatusIcon = CheckCircle;
            iconColor = '#8B5CF6';
          } else if (status === 'ongoing') {
            statusColor = { bg: 'rgba(120, 53, 15, 0.1)', text: '#78350F', border: 'rgba(120, 53, 15, 0.3)', borderLeft: '4px solid #78350F' };
            StatusIcon = Play;
            iconColor = '#78350F';
          } else if (status === 'scheduled') {
            statusColor = { bg: 'rgba(234, 179, 8, 0.1)', text: '#A16207', border: 'rgba(234, 179, 8, 0.3)', borderLeft: '4px solid #EAB308' };
            StatusIcon = Clock;
            iconColor = '#A16207';
          } else if (status === 'cancelled') {
            statusColor = { bg: 'rgba(239, 68, 68, 0.1)', text: 'var(--danger)', border: 'rgba(239, 68, 68, 0.3)', borderLeft: '4px solid var(--danger)' };
            StatusIcon = XCircle;
            iconColor = 'var(--danger)';
          }

          return (
            <Link href={`/admin/jobs/${job.id}`} key={job.id} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="glass-panel responsive-flex-stack" style={{ 
                padding: "1.5rem", 
                transition: "all 0.2s ease-in-out",
                cursor: "pointer",
                borderLeft: statusColor.borderLeft,
              }}>
                <div>
                  <h3 style={{ margin: "0 0 0.5rem 0", display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    Ticket #{job.ticket_number}
                    <StatusIcon size={16} color={iconColor} />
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
                        Rescheduled
                      </span>
                    )}
                  </h3>
                  <div style={{ display: "flex", gap: "1.5rem", color: "var(--text-muted)", fontSize: "0.875rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <Building size={14} />
                      {job.client_name || '—'}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                      <Clock size={14} />
                      {formatSGTDate(job.requested_start_time)}
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <span style={{ 
                    padding: "0.25rem 0.5rem", 
                    backgroundColor: statusColor.bg, 
                    color: statusColor.text,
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
