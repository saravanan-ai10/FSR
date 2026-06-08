import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Clock, Building, Calendar, Users, ShieldCheck } from "lucide-react";
import GenerateReportButton from "@/app/components/GenerateReportButton";
import DeleteJobButton from "@/app/components/DeleteJobButton";
import EditAllocationForm from "@/app/components/EditAllocationForm";
import RescheduleVisitModal from "@/app/components/RescheduleVisitModal";
import LockTicketButton from "@/app/components/LockTicketButton";
import GenerateInvoiceButton from "@/app/components/GenerateInvoiceButton";
import CancelTicketButton from "@/app/components/CancelTicketButton";
import { Ban } from "lucide-react";
import { formatSGTDisplay } from "@/utils/timezone";

export default async function AdminJobDetailsPage({ params }: { params: Promise<{ id: string }> }) {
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
  const jobId = resolvedParams.id;

  // Fetch job details
  const { data: job } = await supabase
    .from("jobs")
    .select(`
      *,
      contractor:contractors(name, contact_email, contact_phone),
      allocations:job_allocations(engineer:profiles(id, full_name, role))
    `)
    .eq("id", jobId)
    .single();

  if (!job) {
    return (
      <div className="container" style={{ paddingTop: "2rem", textAlign: "center" }}>
        <h1>Job not found</h1>
        <Link href="/admin/jobs" className="btn btn-outline" style={{ display: "inline-block", marginTop: "1rem" }}>Back to Job Allocations</Link>
      </div>
    );
  }

  // Fetch all logs for this job
  const { data: logs } = await supabase
    .from("job_logs")
    .select(`
      *,
      engineer:profiles(full_name)
    `)
    .eq("job_id", job.id)
    .order("updated_at", { ascending: false });

  let allEngineers = null;
  if (job.status === 'scheduled' || job.status === 'ongoing') {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('role', ['fe', 'intern'])
      .order('full_name');
    allEngineers = data;
  }

  const formatTime = (timeStr: string) => {
    if (!timeStr) return "Not logged yet";
    return formatSGTDisplay(timeStr);
  };

  const isFinished = job.status === 'finished' || job.status === 'completed';
  const isLocked = job.status === 'completed';
  const isOngoing = job.status === 'ongoing';

  const status = job.status?.toLowerCase();
  let statusBadgeStyle = { bg: "var(--primary-glow)", color: "var(--primary)" };
  if (status === 'completed') {
    statusBadgeStyle = { bg: "rgba(16, 185, 129, 0.1)", color: "var(--success)" };
  } else if (status === 'finished') {
    statusBadgeStyle = { bg: "rgba(139, 92, 246, 0.1)", color: "#6D28D9" };
  } else if (status === 'ongoing') {
    statusBadgeStyle = { bg: "rgba(120, 53, 15, 0.1)", color: "#78350F" };
  } else if (status === 'scheduled') {
    statusBadgeStyle = { bg: "rgba(234, 179, 8, 0.1)", color: "#A16207" };
  } else if (status === 'cancelled') {
    statusBadgeStyle = { bg: "rgba(239, 68, 68, 0.1)", color: "var(--danger)" };
  }

  return (
    <div style={{ paddingBottom: "4rem" }}>
      <header className="responsive-header">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <Link href="/admin/jobs" className="btn btn-outline" style={{ padding: "0.5rem" }}>
            <ArrowLeft size={18} />
          </Link>
          <h1 style={{ margin: 0 }}>Ticket #{job.ticket_number}</h1>
          <DeleteJobButton jobId={job.id} />
        </div>
        <div className="responsive-header-actions">
          <span style={{ 
            padding: "0.5rem 1rem", 
            backgroundColor: statusBadgeStyle.bg, 
            color: statusBadgeStyle.color,
            borderRadius: "var(--radius-md)", 
            fontWeight: "bold",
            textTransform: "capitalize"
          }}>
            {job.status}
          </span>
        </div>
      </header>

      <div className="responsive-grid">
        
        {/* Left Column: Job Details */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div className="glass-panel" style={{ padding: "1.5rem" }}>
            <h3 style={{ marginTop: 0, marginBottom: "1.5rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem" }}>Dispatch Details</h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Requested Start Time</span>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: "bold" }}>
                  <Calendar size={16} />
                  {formatSGTDisplay(job.requested_start_time)}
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

              <div>
                {job.status === 'scheduled' ? (
                  <EditAllocationForm 
                    jobId={job.id} 
                    currentAllocations={job.allocations || []} 
                    allEngineers={allEngineers || []} 
                  />
                ) : job.status === 'ongoing' ? (
                  <RescheduleVisitModal
                    jobId={job.id}
                    allEngineers={allEngineers || []}
                    currentAllocations={job.allocations || []}
                  />
                ) : (
                  <>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block", marginBottom: "0.5rem" }}>Allocated Engineers</span>
                    {job.allocations?.map((a: any) => (
                      <Link href={`/admin/engineers/${a.engineer?.id}`} key={a.engineer?.id} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: "500", textDecoration: "none", color: "var(--primary)" }}>
                        <Users size={16} />
                        {a.engineer?.full_name}
                      </Link>
                    ))}
                  </>
                )}
              </div>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "1.5rem" }}>
              {isFinished && (
                <>
                  <GenerateReportButton job={job} logs={logs || []} />
                  <GenerateInvoiceButton job={job} logs={logs || []} />
                </>
              )}
              {!isLocked && (job.status === 'finished' || job.status === 'ongoing') && (
                <LockTicketButton jobId={job.id} />
              )}
              {!isLocked && job.status !== 'cancelled' && (
                <CancelTicketButton jobId={job.id} />
              )}
              {isLocked && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.6rem 1rem', borderRadius: 'var(--radius-md)',
                  backgroundColor: 'rgba(16,185,129,0.08)',
                  border: '1px solid rgba(16,185,129,0.3)',
                  color: 'var(--success)', fontWeight: 'bold', fontSize: '0.85rem'
                }}>
                  <ShieldCheck size={15} /> Ticket is Locked
                </div>
              )}
              {job.status === 'cancelled' && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                  padding: '0.6rem 1rem', borderRadius: 'var(--radius-md)',
                  backgroundColor: 'rgba(239,68,68,0.08)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  color: 'var(--danger)', fontWeight: 'bold', fontSize: '0.85rem'
                }}>
                  <Ban size={15} /> Ticket is Cancelled
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Execution Logs */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          <h2 style={{ marginTop: "1rem", marginBottom: 0 }}>Execution Logs & Summaries</h2>
          
          {(!logs || logs.length === 0) && (
            <div className="glass-panel" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
              No execution logs have been recorded yet.
            </div>
          )}

          {logs?.map((log: any) => (
            <div key={log.id} className="glass-panel" style={{ padding: "1.5rem" }}>
              <h3 style={{ marginTop: 0, marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--secondary)" }}>
                <Users size={18} />
                Log by {log.engineer?.full_name}
              </h3>

              <div className="responsive-form-grid" style={{ marginBottom: "2rem" }}>
                <div>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Start Time (From Home)</span>
                  <div style={{ fontWeight: "500", marginTop: "0.25rem" }}>{formatTime(log.start_from_home)}</div>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Onsite Arrival</span>
                  <div style={{ fontWeight: "500", marginTop: "0.25rem" }}>{formatTime(log.onsite_arrival)}</div>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Activity Start Time</span>
                  <div style={{ fontWeight: "500", marginTop: "0.25rem" }}>{formatTime(log.activity_start)}</div>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Activity End Time</span>
                  <div style={{ fontWeight: "500", marginTop: "0.25rem" }}>{formatTime(log.activity_end)}</div>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Onsite Depart</span>
                  <div style={{ fontWeight: "500", marginTop: "0.25rem" }}>{formatTime(log.onsite_depart)}</div>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Reached Home</span>
                  <div style={{ fontWeight: "500", marginTop: "0.25rem" }}>{formatTime(log.end_reached_home)}</div>
                </div>
              </div>
              
              <div style={{ paddingTop: "1.5rem", borderTop: "1px solid var(--border-color)" }}>
                <div style={{ marginBottom: "1.5rem" }}>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block", marginBottom: "0.5rem" }}>Parts Replaced / Installed</span>
                  
                  {(!log.parts_used || log.parts_used.length === 0) ? (
                    <div style={{ padding: "0.75rem 1rem", backgroundColor: "var(--bg-main)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)", fontStyle: "italic", color: "var(--text-muted)" }}>
                      {log.arrived_serial_number ? `Legacy Serial: ${log.arrived_serial_number}` : "No parts recorded."}
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                      {log.parts_used.map((part: any, i: number) => (
                        <div key={i} style={{ padding: "0.75rem 1rem", backgroundColor: "var(--bg-main)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div>
                            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>{part.part_name || 'Installed Part'}</span>
                            <div style={{ fontFamily: "monospace", fontWeight: "bold", color: "var(--primary)" }}>{part.installed_serial}</div>
                          </div>
                          {part.removed_serial ? (
                            <div style={{ textAlign: "right" }}>
                              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block", marginBottom: "0.25rem" }}>Removed / Faulty</span>
                              <div style={{ fontFamily: "monospace", color: "var(--danger)" }}>{part.removed_serial}</div>
                            </div>
                          ) : (
                            <div style={{ fontSize: "0.75rem", color: "var(--success)", fontWeight: "500", padding: "0.25rem 0.5rem", backgroundColor: "rgba(16, 185, 129, 0.1)", borderRadius: "var(--radius-sm)" }}>
                              Fresh Install
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block", marginBottom: "0.5rem" }}>Activity Summary</span>
                  <div style={{ padding: "1rem", backgroundColor: "var(--bg-main)", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)", minHeight: "80px", whiteSpace: "pre-wrap" }}>
                    {log.summary || "No summary provided."}
                  </div>
                </div>
              </div>
            </div>
          ))}

        </div>

      </div>
    </div>
  );
}
