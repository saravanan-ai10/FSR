import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import AddJobForm from "@/app/components/AddJobForm";
import Link from "next/link";
import { ArrowLeft, Clock, Users, Building, Edit2 } from "lucide-react";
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
    { data: clients },
    { data: contractors },
    { data: engineers }
  ] = await Promise.all([
    supabase.from("clients").select("id, name").order("name"),
    supabase.from("contractors").select("id, name").order("name"),
    supabase.from("profiles").select("id, full_name").in("role", ["fe", "intern"]).order("full_name")
  ]);

  // Build dynamic jobs query based on searchParams
  let jobsQuery = supabase
    .from("jobs")
    .select(`
      *,
      description,
      client:clients(name),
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
    <div className="container" style={{ paddingTop: "2rem", paddingBottom: "2rem" }}>
      <header className="responsive-header">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link href="/admin" className="btn btn-outline" style={{ padding: "0.5rem" }}>
            <ArrowLeft size={18} />
          </Link>
          <h1 style={{ margin: 0 }}>Job Allocation</h1>
        </div>
      </header>

      <div style={{ display: "flex", flexDirection: "column", gap: "3rem" }}>
        
        <section>
          <AddJobForm 
            clients={clients || []} 
            contractors={contractors || []} 
            engineers={engineers || []} 
          />
        </section>

        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2>Job Allocations</h2>
          </div>
          
          <Suspense fallback={<div>Loading filters...</div>}>
            <JobFilters contractors={contractors || []} />
          </Suspense>

          <div className="glass-panel responsive-table-wrapper">
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
                  <th style={{ padding: "1rem" }}>Ticket No.</th>
                  <th style={{ padding: "1rem" }}>Client / Contractor</th>
                  <th style={{ padding: "1rem" }}>Requested Time</th>
                  <th style={{ padding: "1rem" }}>Engineers Assigned</th>
                  <th style={{ padding: "1rem" }}>Status</th>
                  <th style={{ padding: "1rem", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentJobs?.length === 0 && <tr><td colSpan={6} style={{ padding: "1rem", textAlign: "center" }}>No jobs allocated yet.</td></tr>}
                {recentJobs?.map((job: any) => (
                  <tr key={job.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                    <td style={{ padding: "1rem", fontWeight: "bold" }}>
                      <Link href={`/admin/jobs/${job.id}`} style={{ color: "var(--primary)", textDecoration: "none" }}>
                        {job.ticket_number}
                      </Link>
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Building size={14} color="var(--text-muted)" />
                        <span>{job.client?.name}</span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                        <span>via {job.contractor?.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Clock size={14} color="var(--text-muted)" />
                        {new Date(job.requested_start_time).toLocaleString()}
                      </div>
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Users size={14} color="var(--text-muted)" />
                        {job.allocations?.map((a: any) => a.engineer?.full_name).join(", ")}
                      </div>
                    </td>
                    <td style={{ padding: "1rem" }}>
                      <span style={{ 
                        padding: "0.25rem 0.5rem", 
                        backgroundColor: job.status === 'scheduled' ? "rgba(245, 158, 11, 0.1)" : job.status === 'finished' ? "rgba(16, 185, 129, 0.1)" : "var(--primary-glow)", 
                        color: job.status === 'scheduled' ? "var(--warning)" : job.status === 'finished' ? "var(--success)" : "var(--primary)",
                        borderRadius: "var(--radius-sm)", 
                        fontSize: "0.75rem",
                        textTransform: "capitalize"
                      }}>
                        {job.status}
                      </span>
                    </td>
                    <td style={{ padding: "1rem", textAlign: "right", display: "flex", justifyContent: "flex-end", gap: "0.5rem", alignItems: "center" }}>
                      {job.status === 'scheduled' && (
                        <EditJobModal 
                          job={job} 
                          clients={clients || []} 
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
