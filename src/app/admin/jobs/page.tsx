import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import AddJobForm from "@/app/components/AddJobForm";
import Link from "next/link";
import { Clock, Users, Building, Edit2 } from "lucide-react";
import { formatSGTDisplay } from "@/utils/timezone";
import DeleteJobButton from "@/app/components/DeleteJobButton";
import EditJobModal from "@/app/components/EditJobModal";
import JobFilters from "@/app/components/JobFilters";
import { Suspense } from "react";

export default async function JobAllocation(props: { searchParams?: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const searchParams = await props.searchParams || {};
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

  // Fetch all resources needed for the form
  const [
    { data: contractors },
    { data: engineers }
  ] = await Promise.all([
    supabase.from("contractors").select("id, name").order("name"),
    supabase.from("profiles").select("id, full_name").in("role", ["fe", "intern"]).order("full_name")
  ]);

  // Build dynamic jobs query based on searchParams
  let jobsQuery = supabase
    .from("jobs")
    .select(`
      *,
      contractor:contractors(name),
      allocations:job_allocations(engineer:profiles(id, full_name))
    `);

  const month = searchParams?.month as string;
  const startDate = searchParams?.startDate as string;
  const endDate = searchParams?.endDate as string;
  const contractorId = searchParams?.contractorId as string;

  if (month) {
    const [yearStr, monthStr] = month.split('-');
    const year = parseInt(yearStr);
    const m = parseInt(monthStr) - 1; // 0-indexed
    const start = new Date(year, m, 1).toISOString();
    const end = new Date(year, m + 1, 0, 23, 59, 59, 999).toISOString();
    jobsQuery = jobsQuery.gte('requested_start_time', start).lte('requested_start_time', end);
  } else if (startDate && endDate) {
    jobsQuery = jobsQuery.gte('requested_start_time', new Date(startDate).toISOString())
                         .lte('requested_start_time', new Date(endDate + 'T23:59:59.999Z').toISOString());
  }

  if (contractorId) {
    jobsQuery = jobsQuery.eq('contractor_id', contractorId);
  }

  if (!month && (!startDate || !endDate) && !contractorId) {
    jobsQuery = jobsQuery.limit(15);
  } else {
    jobsQuery = jobsQuery.limit(100);
  }

  const { data: recentJobs } = await jobsQuery.order("requested_start_time", { ascending: false });

  return (
    <div style={{ paddingBottom: "2rem" }}>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 style={{ fontSize: "1.625rem" }}>Job Allocation</h1>
          <p style={{ margin: 0, fontSize: "0.875rem", marginTop: "0.125rem" }}>Schedule and manage client/contractor tickets</p>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
        
        <section>
          <AddJobForm 
            contractors={contractors || []} 
            engineers={engineers || []} 
          />
        </section>

        <section>
          <div className="section-header" style={{ marginBottom: "1rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.0625rem" }}>Job Allocations</h2>
          </div>
          
          <Suspense fallback={<div>Loading filters...</div>}>
            <JobFilters contractors={contractors || []} />
          </Suspense>

          <div className="data-table-wrapper" style={{ marginTop: "1rem" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ticket No.</th>
                  <th>Client / Contractor</th>
                  <th>Requested Time</th>
                  <th>Engineers</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentJobs?.length === 0 && <tr><td colSpan={6} style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>No jobs allocated yet.</td></tr>}

                {recentJobs?.map((job: any) => (
                  <tr key={job.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                    <td style={{ padding: "1rem", fontWeight: "bold" }}>
                      <Link href={`/admin/jobs/${job.id}`} style={{ color: "var(--primary)", textDecoration: "none" }}>
                        {job.ticket_number}
                      </Link>
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <div style={{ fontWeight: 500, color: "var(--text-main)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Building size={14} color="var(--text-muted)" />
                        <span>{job.client_name || '—'}</span>
                        {job.client_map_link && (
                          <a href={job.client_map_link} target="_blank" rel="noopener noreferrer" title="View on Google Maps" style={{ color: "var(--primary)", display: "flex", alignItems: "center", marginLeft: "0.25rem" }}>
                            📍
                          </a>
                        )}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.125rem" }}>via {job.contractor?.name}</div>
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Clock size={14} color="var(--text-muted)" />
                        {formatSGTDisplay(job.requested_start_time)}
                      </div>
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Users size={14} color="var(--text-muted)" />
                        {job.allocations?.map((a: any) => a.engineer?.full_name).join(", ")}
                      </div>
                    </td>
                    <td style={{ padding: "1rem" }}>
                      {(() => {
                        const status = job.status?.toLowerCase();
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
                            backgroundColor: bg,
                            color: color,
                            borderRadius: "var(--radius-sm)", 
                            fontSize: "0.75rem",
                            fontWeight: "500",
                            textTransform: "capitalize"
                          }}>
                            {job.status}
                          </span>
                        );
                      })()}
                    </td>
                    <td style={{ padding: "1rem", textAlign: "right", display: "flex", justifyContent: "flex-end", gap: "0.5rem", alignItems: "center" }}>
                      {job.status === 'scheduled' && (
                        <EditJobModal 
                          job={job} 
                          clients={[]} 
                          contractors={contractors || []} 
                          engineers={engineers || []} 
                        />
                      )}
                      <DeleteJobButton jobId={job.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </div>
  );
}
