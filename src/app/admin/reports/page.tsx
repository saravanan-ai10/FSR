import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Clock, Building, User, ReceiptText, Download, Briefcase } from "lucide-react";
import { formatSGTDate } from "@/utils/timezone";
import ReportsFilter from "@/app/components/ReportsFilter";
import ExportCsvButton from "@/app/components/ExportCsvButton";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | undefined }> }) {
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

  const params = await searchParams;
  const month = params.month;
  const startDate = params.startDate;
  const endDate = params.endDate;
  const clientId = params.clientId;
  const engineerId = params.engineerId;

  // 1. Fetch all jobs with clients (for joining locally, since Supabase nested filtering can be tricky)
  const { data: jobs } = await supabase.from('jobs').select('id, ticket_number, client_id, status, client:clients(name), contractor:contractors(name)');
  const jobMap = new Map((jobs || []).map(j => [j.id, j]));

  // 2. Fetch logs
  let logsQuery = supabase
    .from('job_logs')
    .select(`
      *,
      engineer:profiles(full_name)
    `)
    .not('start_from_home', 'is', null)
    .not('end_reached_home', 'is', null)
    .order('updated_at', { ascending: false });

  if (engineerId) {
    logsQuery = logsQuery.eq('engineer_id', engineerId);
  }

  // Apply Date Filters based on start_from_home
  if (month) {
    const startOfMonth = new Date(`${month}-01T00:00:00Z`);
    const endOfMonth = new Date(startOfMonth);
    endOfMonth.setMonth(endOfMonth.getMonth() + 1);
    logsQuery = logsQuery.gte('start_from_home', startOfMonth.toISOString()).lt('start_from_home', endOfMonth.toISOString());
  } else if (startDate && endDate) {
    logsQuery = logsQuery.gte('start_from_home', new Date(`${startDate}T00:00:00Z`).toISOString())
                         .lte('start_from_home', new Date(`${endDate}T23:59:59Z`).toISOString());
  }

  const { data: logs } = await logsQuery;

  // Filter logs by Client ID if specified
  let filteredLogs = logs || [];
  if (clientId) {
    filteredLogs = filteredLogs.filter(log => jobMap.get(log.job_id)?.client_id === clientId);
  }

  // Fetch lists for filters
  const { data: clients } = await supabase.from('clients').select('id, name').order('name');
  const { data: engineers } = await supabase.from('profiles').select('id, full_name').in('role', ['fe', 'intern']).order('full_name');

  // Helper to calculate hours between two ISO strings
  const getHours = (start: string | null, end: string | null) => {
    if (!start || !end) return 0;
    const diffMs = new Date(end).getTime() - new Date(start).getTime();
    return Math.max(0, diffMs / (1000 * 60 * 60)); // Return in hours
  };

  // Helper to format hours decimal to "X hrs Y mins" or "X hr Y mins"
  const formatDuration = (hoursDecimal: number) => {
    const totalMinutes = Math.round(hoursDecimal * 60);
    const hrs = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    
    const hText = hrs > 0 ? `${hrs} hr${hrs > 1 ? 's' : ''}` : '';
    const mText = mins > 0 ? `${mins} min${mins > 1 ? 's' : ''}` : '';
    
    return [hText, mText].filter(Boolean).join(' ') || '0 mins';
  };

  let aggregateTotalHours = 0;
  let aggregateOnsiteHours = 0;

  const reportData = filteredLogs.map((log: any) => {
    const jobInfo = jobMap.get(log.job_id) as any;
    const totalHours = getHours(log.start_from_home, log.end_reached_home);
    const onsiteHours = getHours(log.onsite_arrival, log.onsite_depart);
    
    aggregateTotalHours += totalHours;
    aggregateOnsiteHours += onsiteHours;

    return {
      ...log,
      ticket_number: jobInfo?.ticket_number || 'Unknown',
      client_name: jobInfo?.client?.name || 'Unknown',
      contractor_name: jobInfo?.contractor?.name || 'Unknown',
      status: jobInfo?.status || 'unknown',
      total_hours: totalHours.toFixed(2),
      onsite_hours: onsiteHours.toFixed(2),
      total_duration: formatDuration(totalHours),
      onsite_duration: formatDuration(onsiteHours),
    };
  });

  const totalJobs = new Set(reportData.map((r: any) => r.job_id)).size;

  return (
    <div style={{ paddingBottom: "4rem" }}>
      <header className="responsive-header">
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <div style={{ padding: "0.5rem", backgroundColor: "rgba(79, 70, 229, 0.08)", borderRadius: "50%", border: "1px solid var(--border-color)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <ReceiptText size={24} color="var(--primary)" />
          </div>
          <div>
            <h1 className="page-title" style={{ margin: 0 }}>Reports & Time Analytics</h1>
            <p style={{ margin: 0, color: "var(--text-muted)" }}>Monitor travel time, onsite work, and export CSV logs</p>
          </div>
        </div>
      </header>

      <ReportsFilter clients={clients || []} engineers={engineers || []} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
        <div className="glass-panel" style={{ display: "flex", alignItems: "center", gap: "1.5rem", padding: "1.5rem" }}>
          <div style={{ padding: "1rem", backgroundColor: "rgba(59, 130, 246, 0.1)", borderRadius: "var(--radius-md)", color: "var(--secondary)" }}>
            <Briefcase size={24} />
          </div>
          <div>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{totalJobs}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Total Jobs Logged</div>
          </div>
        </div>

        <div className="glass-panel" style={{ display: "flex", alignItems: "center", gap: "1.5rem", padding: "1.5rem" }}>
          <div style={{ padding: "1rem", backgroundColor: "rgba(16, 185, 129, 0.1)", borderRadius: "var(--radius-md)", color: "var(--success)" }}>
            <Clock size={24} />
          </div>
          <div>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{formatDuration(aggregateTotalHours)}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Total Logged Time (Travel + Work)</div>
          </div>
        </div>

        <div className="glass-panel" style={{ display: "flex", alignItems: "center", gap: "1.5rem", padding: "1.5rem" }}>
          <div style={{ padding: "1rem", backgroundColor: "var(--primary-glow)", borderRadius: "var(--radius-md)", color: "var(--primary)" }}>
            <Building size={24} />
          </div>
          <div>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{formatDuration(aggregateOnsiteHours)}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Total Billable Onsite Time</div>
          </div>
        </div>
      </div>

      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h2 style={{ margin: 0 }}>Detailed Logs</h2>
          <ExportCsvButton data={reportData} />
        </div>
        
        {reportData.length === 0 ? (
          <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", color: "var(--text-muted)" }}>
            No logs found for the selected filters.
          </div>
        ) : (
          <div className="glass-panel responsive-table-wrapper">
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-color)", backgroundColor: "var(--bg-main)" }}>
                  <th style={{ padding: "1rem", fontWeight: "600", color: "var(--text-muted)", fontSize: "0.875rem" }}>Date</th>
                  <th style={{ padding: "1rem", fontWeight: "600", color: "var(--text-muted)", fontSize: "0.875rem" }}>Ticket</th>
                  <th style={{ padding: "1rem", fontWeight: "600", color: "var(--text-muted)", fontSize: "0.875rem" }}>Status</th>
                  <th style={{ padding: "1rem", fontWeight: "600", color: "var(--text-muted)", fontSize: "0.875rem" }}>Client</th>
                  <th style={{ padding: "1rem", fontWeight: "600", color: "var(--text-muted)", fontSize: "0.875rem" }}>Contractor</th>
                  <th style={{ padding: "1rem", fontWeight: "600", color: "var(--text-muted)", fontSize: "0.875rem" }}>Engineer</th>
                  <th style={{ padding: "1rem", fontWeight: "600", color: "var(--text-muted)", fontSize: "0.875rem" }}>Total Time</th>
                  <th style={{ padding: "1rem", fontWeight: "600", color: "var(--primary)", fontSize: "0.875rem" }}>Onsite Time</th>
                </tr>
              </thead>
              <tbody>
                {reportData.map((row: any) => (
                  <tr key={row.id} style={{ borderBottom: "1px solid var(--border-color)" }} className="table-row-hover">
                    <td style={{ padding: "1rem", fontSize: "0.875rem", whiteSpace: "nowrap" }}>
                      {formatSGTDate(row.start_from_home)}
                    </td>
                    <td style={{ padding: "1rem", fontWeight: "500" }}>
                      <Link href={`/admin/jobs/${row.job_id}`} style={{ color: "var(--secondary)", textDecoration: "none" }}>
                        #{row.ticket_number}
                      </Link>
                    </td>
                    <td style={{ padding: "1rem", fontSize: "0.875rem" }}>
                      {(() => {
                        const status = row.status?.toLowerCase();
                        let bg = "var(--primary-glow)";
                        let color = "var(--primary)";
                        if (status === 'completed') {
                          bg = "rgba(16, 185, 129, 0.1)";
                          color = "var(--success)";
                        } else if (status === 'finished') {
                          bg = "rgba(139, 92, 246, 0.1)";
                          color = "#6D28D9";
                        } else if (status === 'ongoing') {
                          bg = "rgba(120, 53, 15, 0.1)";
                          color = "#78350F";
                        } else if (status === 'scheduled') {
                          bg = "rgba(234, 179, 8, 0.1)";
                          color = "#A16207";
                        } else if (status === 'cancelled') {
                          bg = "rgba(239, 68, 68, 0.1)";
                          color = "var(--danger)";
                        }
                        return (
                          <span style={{ 
                            padding: "0.25rem 0.5rem", 
                            borderRadius: "var(--radius-sm)", 
                            fontSize: "0.75rem", 
                            fontWeight: "bold",
                            backgroundColor: bg,
                            color: color
                          }}>
                            {row.status}
                          </span>
                        );
                      })()}
                    </td>
                    <td style={{ padding: "1rem", fontSize: "0.875rem" }}>{row.client_name}</td>
                    <td style={{ padding: "1rem", fontSize: "0.875rem" }}>{row.contractor_name}</td>
                    <td style={{ padding: "1rem", fontSize: "0.875rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <User size={14} color="var(--text-muted)" /> {row.engineer?.full_name}
                    </td>
                    <td style={{ padding: "1rem", fontSize: "0.875rem", color: "var(--text-muted)" }}>{row.total_duration}</td>
                    <td style={{ padding: "1rem", fontSize: "0.875rem", fontWeight: "bold", color: "var(--primary)" }}>{row.onsite_duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
