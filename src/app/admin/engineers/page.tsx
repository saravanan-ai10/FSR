import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { User, Activity, Briefcase, MapPin, MapPinOff } from "lucide-react";

export default async function EngineersList() {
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

  // Fetch all engineers and their ongoing jobs + live status
  const { data: engineers } = await supabase
    .from("profiles")
    .select(`
      id,
      full_name,
      email,
      role,
      engineer_status,
      active_job_id,
      status_updated_at,
      job_allocations(
        job:jobs(id, ticket_number, status, client:clients(name))
      )
    `)
    .in("role", ["fe", "intern"])
    .order("full_name");

  const onsiteEngineers = engineers?.filter((e: any) => e.engineer_status === 'onsite').length || 0;
  const totalEngineers = engineers?.length || 0;

  // Generate a deterministic colour for avatar from name
  const avatarColors = ['#2563EB','#7C3AED','#059669','#D97706','#DC2626','#0284C7','#0D9488'];
  const getAvatarColor = (name: string) => avatarColors[name.charCodeAt(0) % avatarColors.length];
  const getInitials = (name: string) => name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div style={{ paddingBottom: "3rem" }}>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 style={{ fontSize: "1.625rem" }}>Engineer Tracking</h1>
          <p style={{ margin: 0, fontSize: "0.875rem", marginTop: "0.125rem" }}>
            Live field engineer status and allocations
          </p>
        </div>
        {/* Live summary pill */}
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.375rem 0.875rem", backgroundColor: "var(--success-bg)", border: "1px solid var(--success-border)", borderRadius: "var(--radius-full)", fontSize: "0.8125rem", fontWeight: 600, color: "var(--success)" }}>
            <span className="pulse-indicator" style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: "var(--success)", display: "inline-block" }} />
            {onsiteEngineers} On-site
          </div>
          <div style={{ padding: "0.375rem 0.875rem", backgroundColor: "var(--bg-muted)", border: "1px solid var(--border-color)", borderRadius: "var(--radius-full)", fontSize: "0.8125rem", fontWeight: 600, color: "var(--text-muted)" }}>
            {totalEngineers - onsiteEngineers} Available
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: "1rem" }}>
        {engineers?.map((eng: any) => {
          const isOnsite = eng.engineer_status === 'onsite';
          const allocations = eng.job_allocations || [];
          const activeAllocations = allocations.filter((a: any) =>
            a.job?.status === 'ongoing' || a.job?.status === 'scheduled' || a.job?.status === 'finished'
          );
          const statusAge = eng.status_updated_at
            ? Math.round((Date.now() - new Date(eng.status_updated_at).getTime()) / 60000)
            : null;
          const avatarColor = getAvatarColor(eng.full_name || 'A');
          const initials = getInitials(eng.full_name || 'N/A');

          return (
            <Link href={`/admin/engineers/${eng.id}`} key={eng.id} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="glass-panel" style={{
                padding: "1.25rem",
                cursor: "pointer",
                transition: "all 0.18s ease",
              }}>
                {/* Top row: Avatar + Name + Status badge */}
                <div style={{ display: "flex", alignItems: "center", gap: "0.875rem", marginBottom: "1rem" }}>
                  {/* Avatar with status dot */}
                  <div style={{ position: "relative", flexShrink: 0 }}>
                    <div style={{
                      width: "2.75rem", height: "2.75rem",
                      borderRadius: "50%",
                      backgroundColor: avatarColor,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: "white", fontSize: "0.875rem", fontWeight: 700,
                      letterSpacing: "0.05em",
                    }}>
                      {initials}
                    </div>
                    <span style={{
                      position: "absolute", bottom: 1, right: 1,
                      width: 11, height: 11, borderRadius: "50%",
                      backgroundColor: isOnsite ? "#059669" : "#9CA3AF",
                      border: "2px solid white",
                      display: "block",
                    }} />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: "0.9375rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: "var(--text-main)" }}>
                      {eng.full_name}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", textTransform: "capitalize", marginTop: "0.125rem" }}>
                      {eng.role === 'fe' ? 'Field Engineer' : 'Intern'}
                    </div>
                  </div>

                  <span className={`badge ${isOnsite ? 'badge-success' : 'badge-neutral'}`}>
                    {isOnsite ? <MapPin size={10} /> : <MapPinOff size={10} />}
                    {isOnsite ? 'On-site' : 'Off-site'}
                  </span>
                </div>

                {/* Status detail */}
                <div style={{
                  padding: "0.625rem 0.75rem",
                  backgroundColor: isOnsite ? "var(--success-bg)" : "var(--bg-muted)",
                  borderRadius: "var(--radius-md)",
                  display: "flex", alignItems: "center", gap: "0.625rem",
                  border: `1px solid ${isOnsite ? "var(--success-border)" : "var(--border-color)"}`,
                }}>
                  {isOnsite ? <Activity size={14} color="var(--success)" /> : <Briefcase size={14} color="var(--text-muted)" />}
                  <div style={{ fontSize: "0.8125rem" }}>
                    {isOnsite ? (
                      <>
                        <span style={{ color: "var(--success)", fontWeight: 600 }}>Currently on-site</span>
                        {statusAge !== null && <span style={{ color: "var(--text-muted)", marginLeft: "0.4rem" }}>· {statusAge < 1 ? 'just now' : `${statusAge}m ago`}</span>}
                      </>
                    ) : (
                      <span style={{ color: "var(--text-muted)", fontWeight: 500 }}>Available</span>
                    )}
                  </div>
                </div>

                {/* Active tickets */}
                {activeAllocations.length > 0 && (
                  <div style={{ marginTop: "0.75rem", paddingTop: "0.75rem", borderTop: "1px solid var(--border-color)" }}>
                    {activeAllocations.slice(0, 2).map((alloc: any) => (
                      <div key={alloc.job?.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.78rem", color: "var(--text-muted)", padding: "0.2rem 0" }}>
                        <span style={{ fontFamily: "monospace" }}>#{alloc.job?.ticket_number}</span>
                        <span style={{ color: alloc.job?.status === 'ongoing' ? "var(--warning)" : "var(--text-subtle)", textTransform: "capitalize", fontWeight: 500 }}>{alloc.job?.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          );
        })}

        {(!engineers || engineers.length === 0) && (
          <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "4rem 2rem", color: "var(--text-muted)" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>👤</div>
            <h3 style={{ color: "var(--text-main)" }}>No engineers yet</h3>
            <p>Add engineers in the Resource Master.</p>
          </div>
        )}
      </div>
    </div>
  );
}


