import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock, Building, Calendar, ShieldCheck } from "lucide-react";
import JobExecutionForm from "@/app/components/JobExecutionForm";
import GenerateReportButton from "@/app/components/GenerateReportButton";
import SiteStatusButtons from "@/app/components/SiteStatusButtons";

export default async function JobExecutionPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || (profile.role !== "fe" && profile.role !== "intern" && profile.role !== "admin" && profile.role !== "owner")) {
    redirect("/");
  }

  // Await params in Next.js 15+
  const resolvedParams = await params;
  const jobId = resolvedParams.id;

  // Fetch job details
  const { data: job } = await supabase
    .from("jobs")
    .select(`
      *,
      contractor:contractors(name, contact_email, contact_phone)
    `)
    .eq("id", jobId)
    .single();

  if (!job) {
    return (
      <div className="container" style={{ paddingTop: "2rem", textAlign: "center" }}>
        <h1>Job not found</h1>
        <Link href="/engineer" className="btn btn-outline" style={{ display: "inline-block", marginTop: "1rem" }}>Back to Dashboard</Link>
      </div>
    );
  }

  // Verify the engineer is either allocated or has logged historical visits for this job
  const [
    { data: allocation },
    { data: hasLog }
  ] = await Promise.all([
    supabase
      .from("job_allocations")
      .select("id")
      .eq("job_id", jobId)
      .eq("engineer_id", user.id)
      .maybeSingle(),
    supabase
      .from("job_logs")
      .select("id")
      .eq("job_id", jobId)
      .eq("engineer_id", user.id)
      .limit(1)
      .maybeSingle()
  ]);

  const isAdmin = profile.role === "admin" || profile.role === "owner";

  if (!isAdmin && !allocation && !hasLog) {
    return (
      <div className="container" style={{ paddingTop: "2rem", textAlign: "center" }}>
        <h1>Unauthorized</h1>
        <p>You are not currently assigned to this job and have no historical execution logs for it.</p>
        <Link href="/engineer" className="btn btn-outline" style={{ display: "inline-block", marginTop: "1rem" }}>Back to Dashboard</Link>
      </div>
    );
  }

  // Fetch the engineer's specific logs for this job (or all logs if admin/owner)
  let engineerLogsQuery = supabase
    .from("job_logs")
    .select("*")
    .eq("job_id", job.id);
    
  if (!isAdmin) {
    engineerLogsQuery = engineerLogsQuery.eq("engineer_id", user.id);
  }

  const { data: engineerLogs } = await engineerLogsQuery.order("updated_at", { ascending: false });

  // Fetch all logs for this job (for the report generator)
  const { data: allLogs } = await supabase
    .from("job_logs")
    .select(`*, engineer:profiles(full_name)`)
    .eq("job_id", job.id);

  // Fetch current engineer's live status
  const { data: engineerProfile } = await supabase
    .from("profiles")
    .select("engineer_status, active_job_id")
    .eq("id", user.id)
    .single();

  const isFinished = job.status === "completed" || job.status === "finished" || job.status === "ongoing";

  return (
    <div style={{ paddingBottom: "4rem" }}>
      <header className="responsive-header">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <Link href="/engineer" className="btn btn-outline" style={{ padding: "0.5rem" }}>
            <ArrowLeft size={18} />
          </Link>
          <h1 style={{ margin: 0 }}>Ticket #{job.ticket_number}</h1>
        </div>
      </header>

      <div className="responsive-grid">
        
        {/* Left Column: Read-Only Info */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div className="glass-panel" style={{ padding: "1.5rem" }}>
            <h3 style={{ marginTop: 0, marginBottom: "1.5rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem" }}>Job Details</h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Requested Start Time</span>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: "bold" }}>
                  <Calendar size={16} />
                  {new Date(job.requested_start_time).toLocaleString()}
                </div>
              </div>

              <div>
                <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Client</span>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: "bold" }}>
                  <Building size={16} />
                  {job.client_name || '—'}
                  {job.client_map_link && (
                    <a href={job.client_map_link} target="_blank" rel="noopener noreferrer" style={{ fontSize: "0.8rem", color: "var(--primary)", fontWeight: 400, marginLeft: "0.5rem" }}>📍 Map</a>
                  )}
                </div>
                {job.client_address && (
                  <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginTop: "0.25rem", paddingLeft: "1.5rem" }}>{job.client_address}</div>
                )}
                {(job.poc_name || job.poc_contact) && (
                  <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginTop: "0.5rem", paddingLeft: "1.5rem", display: "flex", flexDirection: "column", gap: "0.15rem" }}>
                    {job.poc_name && <span>PoC: <strong>{job.poc_name}</strong></span>}
                    {job.poc_contact && <span>Contact: <strong>{job.poc_contact}</strong></span>}
                  </div>
                )}
              </div>

              <div>
                <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Main Contractor</span>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: "bold" }}>
                  <Building size={16} />
                  {job.contractor?.name}
                </div>
                {job.contractor_ticket_number && (
                  <div style={{ fontSize: "0.8125rem", color: "var(--text-muted)", marginTop: "0.25rem", paddingLeft: "1.5rem" }}>
                    Ticket #: <strong>{job.contractor_ticket_number}</strong>
                  </div>
                )}
              </div>
            </div>
            
            {isFinished && (
              <GenerateReportButton job={job} logs={allLogs || []} />
            )}

            {job.status !== 'completed' && (
              <div style={{ marginTop: '1rem' }}>
                <SiteStatusButtons
                  jobId={job.id}
                  currentStatus={engineerProfile?.active_job_id === job.id ? engineerProfile?.engineer_status : 'free'}
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Execution Form */}
        <div>
          {job.status === 'completed' ? (
            <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div style={{ 
                width: '64px', height: '64px', borderRadius: '50%',
                backgroundColor: 'rgba(16,185,129,0.1)',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <ShieldCheck size={32} color="var(--success)" />
              </div>
              <h2 style={{ margin: 0, color: 'var(--success)' }}>Ticket Locked</h2>
              <p style={{ color: 'var(--text-muted)', margin: 0, maxWidth: '360px', lineHeight: 1.6 }}>
                This ticket has been officially closed and locked by the administrator.
                All records are now read-only and have been submitted for final reporting.
              </p>
            </div>
          ) : (
            <JobExecutionForm job={job} logs={engineerLogs || []} userRole={profile.role} />
          )}
        </div>

      </div>
    </div>
  );
}
