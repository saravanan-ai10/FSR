import { Briefcase, Users, CheckCircle, Clock, MapPin, MapPinOff } from "lucide-react";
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
    { data: jobsData },
    { data: engineersData },
  ] = await Promise.all([
    supabase.from("jobs").select("status"),
    supabase.from("profiles").select("engineer_status").in("role", ["fe", "intern"])
  ]);

  const scheduledJobsCount = jobsData?.filter(j => j.status === 'scheduled').length || 0;
  const ongoingJobsCount = jobsData?.filter(j => j.status === 'ongoing').length || 0;
  const finishedJobsCount = jobsData?.filter(j => j.status === 'finished').length || 0;
  
  const engineersCount = engineersData?.length || 0;
  const onsiteCount = engineersData?.filter(e => e.engineer_status === 'onsite').length || 0;
  const offsiteCount = engineersCount - onsiteCount;

  // Fetch active engineers for the grid
  const { data: engineers } = await supabase
    .from("profiles")
    .select("id, full_name, nickname, role")
    .in("role", ["fe", "intern"])
    .order("full_name", { ascending: true });

  const { data: clients } = await supabase.from("clients").select("id, name").order("name");
  const { data: contractors } = await supabase.from("contractors").select("id, name").order("name");

  // Fetch jobs for the grid (fetching a wide range, the grid will filter to current week)
  const today = new Date();
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(today.getDate() - 90);
  const ninetyDaysFromNow = new Date();
  ninetyDaysFromNow.setDate(today.getDate() + 90);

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
    .gte("requested_start_time", ninetyDaysAgo.toISOString())
    .lte("requested_start_time", ninetyDaysFromNow.toISOString());

  const metrics = [
    { label: "Scheduled Jobs",      value: scheduledJobsCount, icon: Clock,      color: "#D97706", bg: "#FFFBEB" },
    { label: "Ongoing Jobs",        value: ongoingJobsCount,   icon: Briefcase,  color: "#2563EB", bg: "#EFF6FF" },
    { label: "Finished Jobs",       value: finishedJobsCount,  icon: CheckCircle,color: "#059669", bg: "#ECFDF5" },
    { label: "Total Engineers",     value: engineersCount,     icon: Users,      color: "#7C3AED", bg: "#F5F3FF" },
    { label: "On-site Now",         value: onsiteCount,        icon: MapPin,     color: "#059669", bg: "#ECFDF5", pulse: true },
    { label: "Off-site / Available",value: offsiteCount,       icon: MapPinOff,  color: "#6B7280", bg: "#F3F4F6" },
  ];

  return (
    <div style={{ paddingBottom: "3rem" }}>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 style={{ fontSize: "1.625rem" }}>Dashboard</h1>
          <p style={{ margin: 0, fontSize: "0.875rem", marginTop: "0.125rem" }}>FSM Operations Overview</p>
        </div>
      </div>

      {/* Metrics Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "1rem", marginBottom: "2.5rem" }}>
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="metric-card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div className="metric-card-icon" style={{ backgroundColor: m.bg }}>
                  <Icon size={18} style={{ color: m.color }} />
                </div>
                {(m as any).pulse && (
                  <span className="pulse-indicator" style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "var(--success)", display: "block" }} />
                )}
              </div>
              <div>
                <div className="metric-card-value" style={{ color: m.color }}>{m.value}</div>
                <div className="metric-card-label">{m.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Weekly Schedule Section */}
      <section>
        <div className="section-header" style={{ marginBottom: "1rem" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: "1.125rem" }}>Weekly Schedule</h2>
            <p style={{ margin: "0.25rem 0 0", fontSize: "0.8125rem" }}>Engineer job allocations for the current week</p>
          </div>
        </div>
        <div className="glass-panel" style={{ padding: "1.5rem" }}>
          <WeeklyScheduleGrid
            engineers={engineers || []}
            jobs={(weekJobs as any) || []}
            clients={clients || []}
            contractors={contractors || []}
          />
        </div>
      </section>
    </div>
  );
}

