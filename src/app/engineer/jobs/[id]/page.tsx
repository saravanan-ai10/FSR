import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock, Building, Calendar } from "lucide-react";
import JobExecutionForm from "@/app/components/JobExecutionForm";
import GenerateReportButton from "@/app/components/GenerateReportButton";

export default async function JobExecutionPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile || (profile.role !== "fe" && profile.role !== "intern")) {
    redirect("/admin");
  }

  // Await params in Next.js 15+
  const resolvedParams = await params;
  const jobId = resolvedParams.id;

  // Fetch job details
  const { data: job } = await supabase
    .from("jobs")
    .select(`
      *,
      client:clients(name, contact_email, contact_phone),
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

  // Fetch the engineer's specific log for this job
  const { data: log } = await supabase
    .from("job_logs")
    .select("*")
    .eq("job_id", job.id)
    .eq("engineer_id", user.id)
    .single();

  // Fetch all logs for this job (for the report generator)
  const { data: allLogs } = await supabase
    .from("job_logs")
    .select(`*, engineer:profiles(full_name)`)
    .eq("job_id", job.id);

  const isFinished = job.status === 'finished' || job.status === 'completed';

  return (
    <div className="container" style={{ paddingTop: "2rem", paddingBottom: "4rem" }}>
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
                  {job.client?.name}
                </div>
                {job.client?.contact_phone && <div style={{ fontSize: "0.875rem", marginTop: "0.25rem" }}>Phone: {job.client.contact_phone}</div>}
              </div>

              <div>
                <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Main Contractor</span>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: "bold" }}>
                  <Building size={16} />
                  {job.contractor?.name}
                </div>
              </div>
            </div>
            
            {isFinished && (
              <GenerateReportButton job={job} logs={allLogs || []} />
            )}
          </div>
        </div>

        {/* Right Column: Execution Form */}
        <div>
          <JobExecutionForm job={job} log={log || {}} />
        </div>

      </div>
    </div>
  );
}
