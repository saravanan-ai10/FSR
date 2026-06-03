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
        job:jobs(id, ticket_number, status)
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

      <div className="glass-panel responsive-table-wrapper">
        <table className="data-table" style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
              <th style={{ padding: "1rem" }}>Engineer</th>
              <th style={{ padding: "1rem" }}>Role</th>
              <th style={{ padding: "1rem" }}>Status</th>
              <th style={{ padding: "1rem" }}>Details</th>
              <th style={{ padding: "1rem" }}>Active Tickets</th>
              <th style={{ padding: "1rem", textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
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
                <tr key={eng.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                  {/* Engineer name and avatar */}
                  <td style={{ padding: "1rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <div style={{
                        width: "2.25rem", height: "2.25rem",
                        borderRadius: "50%",
                        backgroundColor: avatarColor,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        color: "white", fontSize: "0.8125rem", fontWeight: 700,
                        letterSpacing: "0.05em",
                        flexShrink: 0
                      }}>
                        {initials}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: "0.9375rem" }}>
                          {eng.full_name}
                        </div>
                        <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                          {eng.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  
                  {/* Role */}
                  <td style={{ padding: "1rem", fontSize: "0.875rem", color: "var(--text-main)" }}>
                    <span style={{ 
                      padding: "0.25rem 0.5rem", 
                      backgroundColor: eng.role === 'fe' ? "rgba(37, 99, 235, 0.08)" : "rgba(124, 58, 237, 0.08)", 
                      color: eng.role === 'fe' ? "var(--primary)" : "var(--secondary)",
                      borderRadius: "var(--radius-sm)", 
                      fontSize: "0.75rem",
                      fontWeight: 600
                    }}>
                      {eng.role === 'fe' ? 'Field Engineer' : 'Intern'}
                    </span>
                  </td>

                  {/* Status */}
                  <td style={{ padding: "1rem" }}>
                    <span className={`badge ${isOnsite ? 'badge-success' : 'badge-neutral'}`} style={{ display: "inline-flex", gap: "0.375rem" }}>
                      {isOnsite ? <span className="pulse-indicator" style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "var(--success)", display: "inline-block" }} /> : <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "var(--text-muted)", display: "inline-block" }} />}
                      {isOnsite ? 'On-site' : 'Off-site'}
                    </span>
                  </td>

                  {/* Details */}
                  <td style={{ padding: "1rem", fontSize: "0.875rem", color: "var(--text-main)" }}>
                    {isOnsite ? (
                      <div>
                        <span style={{ color: "var(--success)", fontWeight: 600 }}>Currently on-site</span>
                        {statusAge !== null && (
                          <span style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginLeft: "0.4rem" }}>
                            ({statusAge < 1 ? 'just now' : `${statusAge}m ago`})
                          </span>
                        )}
                      </div>
                    ) : (
                      <span style={{ color: "var(--text-muted)", fontWeight: 500 }}>Available</span>
                    )}
                  </td>

                  {/* Active tickets */}
                  <td style={{ padding: "1rem" }}>
                    {activeAllocations.length === 0 ? (
                      <span style={{ color: "var(--text-muted)", fontSize: "0.8125rem", fontStyle: "italic" }}>No active tickets</span>
                    ) : (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.375rem" }}>
                        {activeAllocations.map((alloc: any) => (
                          <Link 
                            key={alloc.job?.id}
                            href={`/admin/jobs/${alloc.job?.id}`}
                            className="badge badge-neutral"
                            style={{ 
                              fontFamily: "monospace", 
                              textDecoration: "none",
                              fontSize: "0.75rem",
                              padding: "0.25rem 0.5rem",
                              border: alloc.job?.status === 'ongoing' ? '1px solid var(--warning-border)' : '1px solid var(--border-color)',
                              color: alloc.job?.status === 'ongoing' ? 'var(--warning)' : 'var(--text-muted)'
                            }}
                          >
                            #{alloc.job?.ticket_number}
                          </Link>
                        ))}
                      </div>
                    )}
                  </td>

                  {/* Actions */}
                  <td style={{ padding: "1rem", textAlign: "right" }}>
                    <Link href={`/admin/engineers/${eng.id}`} className="btn btn-outline btn-sm" style={{ padding: "0.375rem 0.75rem", fontSize: "0.8125rem", textDecoration: "none", display: "inline-block" }}>
                      View Profile
                    </Link>
                  </td>
                </tr>
              );
            })}

            {(!engineers || engineers.length === 0) && (
              <tr>
                <td colSpan={6} style={{ textAlign: "center", padding: "4rem 2rem", color: "var(--text-muted)" }}>
                  <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>👤</div>
                  <h3 style={{ color: "var(--text-main)", margin: 0 }}>No engineers yet</h3>
                  <p style={{ margin: "0.25rem 0 0 0" }}>Add engineers in the Resource Master.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}


