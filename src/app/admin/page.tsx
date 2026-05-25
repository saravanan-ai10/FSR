import Image from "next/image";
import { Briefcase, Users, CheckCircle, Clock } from "lucide-react";
import LogoutButton from "@/app/components/LogoutButton";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import WeeklyScheduleGrid from "@/app/components/WeeklyScheduleGrid";

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile) {
    // If no profile exists, sign out and redirect to home
    await supabase.auth.signOut();
    redirect("/");
  }

  if (profile.role !== "admin" && profile.role !== "owner") {
    redirect("/engineer");
  }

  // Fetch metrics dynamically
  const [
    { count: scheduledJobsCount },
    { count: ongoingJobsCount },
    { count: finishedJobsCount },
    { count: engineersCount },
    { data: ongoingAllocations }
  ] = await Promise.all([
    supabase.from("jobs").select("*", { count: 'exact', head: true }).eq('status', 'scheduled'),
    supabase.from("jobs").select("*", { count: 'exact', head: true }).eq('status', 'ongoing'),
    supabase.from("jobs").select("*", { count: 'exact', head: true }).eq('status', 'finished'),
    supabase.from("profiles").select("*", { count: 'exact', head: true }).in("role", ["fe", "intern"]),
    supabase.from("job_allocations").select("engineer_id, jobs!inner(status)").eq("jobs.status", "ongoing")
  ]);

  const uniqueEngineersOnJob = new Set(ongoingAllocations?.map(a => a.engineer_id) || []).size;
  const engineersAtRest = Math.max(0, (engineersCount || 0) - uniqueEngineersOnJob);

  // Fetch active engineers for the grid
  const { data: engineers } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("role", ["fe", "intern"])
    .order("full_name", { ascending: true });

  const { data: clients } = await supabase.from("clients").select("id, name").order("name");
  const { data: contractors } = await supabase.from("contractors").select("id, name").order("name");

  // Fetch jobs for the grid (fetching a wide range, the grid will filter to current week)
  const today = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(today.getDate() - 30);
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(today.getDate() + 30);

  const { data: weekJobs } = await supabase
    .from("jobs")
    .select(`
      id,
      ticket_number,
      requested_start_time,
      status,
      description,
      client_id,
      contractor_id,
      contractor:contractors(name),
      allocations:job_allocations(engineer:profiles(id))
    `)
    .gte("requested_start_time", thirtyDaysAgo.toISOString())
    .lte("requested_start_time", thirtyDaysFromNow.toISOString());

  return (
    <div className="container" style={{ paddingTop: "2rem", paddingBottom: "2rem" }}>
      <header className="responsive-header">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ backgroundColor: "var(--primary)", padding: "0.5rem 1rem", borderRadius: "var(--radius-md)", display: "flex", alignItems: "center" }}>
            <Image src="/logo.png" alt="Rapid Systemz" width={100} height={22} style={{ objectFit: "contain" }} priority />
          </div>
          <h1 style={{ margin: 0, borderLeft: "2px solid var(--border-color)", paddingLeft: "1rem" }}>Admin Dashboard</h1>
        </div>
        <div className="responsive-header-actions">
          <a href="/admin/engineers" className="btn btn-outline" style={{ borderColor: "var(--secondary)", color: "var(--secondary)" }}>Engineer Tracking</a>
          <a href="/admin/jobs" className="btn btn-outline">Job Allocation</a>
          <a href="/admin/resources" className="btn btn-primary">Resource Master</a>
          <LogoutButton />
        </div>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "1.5rem", marginBottom: "3rem" }}>
        {/* Metric Cards */}
        <div className="glass-panel" style={{ display: "flex", alignItems: "center", gap: "1.5rem", padding: "1.5rem" }}>
          <div style={{ padding: "1rem", backgroundColor: "rgba(245, 158, 11, 0.1)", borderRadius: "var(--radius-md)", color: "var(--warning)" }}>
            <Clock size={24} />
          </div>
          <div>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{scheduledJobsCount || 0}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Scheduled Jobs</div>
          </div>
        </div>

        <div className="glass-panel" style={{ display: "flex", alignItems: "center", gap: "1.5rem", padding: "1.5rem" }}>
          <div style={{ padding: "1rem", backgroundColor: "var(--primary-glow)", borderRadius: "var(--radius-md)", color: "var(--primary)" }}>
            <Briefcase size={24} />
          </div>
          <div>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{ongoingJobsCount || 0}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Ongoing Jobs</div>
          </div>
        </div>

        <div className="glass-panel" style={{ display: "flex", alignItems: "center", gap: "1.5rem", padding: "1.5rem" }}>
          <div style={{ padding: "1rem", backgroundColor: "rgba(16, 185, 129, 0.1)", borderRadius: "var(--radius-md)", color: "var(--success)" }}>
            <CheckCircle size={24} />
          </div>
          <div>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{finishedJobsCount || 0}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Finished Jobs</div>
          </div>
        </div>

        <div className="glass-panel" style={{ display: "flex", alignItems: "center", gap: "1.5rem", padding: "1.5rem" }}>
          <div style={{ padding: "1rem", backgroundColor: "var(--primary-glow)", borderRadius: "var(--radius-md)", color: "var(--primary)" }}>
            <Users size={24} />
          </div>
          <div>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{uniqueEngineersOnJob}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Engineers at Job</div>
          </div>
        </div>

        <div className="glass-panel" style={{ display: "flex", alignItems: "center", gap: "1.5rem", padding: "1.5rem" }}>
          <div style={{ padding: "1rem", backgroundColor: "rgba(139, 92, 246, 0.1)", borderRadius: "var(--radius-md)", color: "var(--secondary)" }}>
            <Users size={24} />
          </div>
          <div>
            <div style={{ fontSize: "1.5rem", fontWeight: "bold" }}>{engineersAtRest}</div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>Engineers at Rest</div>
          </div>
        </div>
      </div>

      <section>
        <h2 style={{ marginBottom: "1rem" }}>Weekly Schedule Grid</h2>
        <WeeklyScheduleGrid 
          engineers={engineers || []} 
          jobs={(weekJobs as any) || []} 
          clients={clients || []}
          contractors={contractors || []}
        />
      </section>
    </div>
  );
}
