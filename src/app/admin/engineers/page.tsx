import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, User, Activity, Briefcase } from "lucide-react";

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

  // Fetch all engineers and their ongoing jobs
  const { data: engineers } = await supabase
    .from("profiles")
    .select(`
      id,
      full_name,
      email,
      role,
      job_allocations(
        job:jobs(id, ticket_number, status, client:clients(name))
      )
    `)
    .in("role", ["fe", "intern"])
    .order("full_name");

  return (
    <div className="container" style={{ paddingTop: "2rem", paddingBottom: "4rem" }}>
      <header className="responsive-header">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link href="/admin" className="btn btn-outline" style={{ padding: "0.5rem" }}>
            <ArrowLeft size={18} />
          </Link>
          <h1 style={{ margin: 0 }}>Engineer Tracking</h1>
        </div>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}>
        {engineers?.map((eng: any) => {
          // Find if the engineer has any ongoing jobs
          const allocations = eng.job_allocations || [];
          const ongoingAllocations = allocations.filter((a: any) => a.job?.status === "ongoing");
          const isBusy = ongoingAllocations.length > 0;

          return (
            <Link href={`/admin/engineers/${eng.id}`} key={eng.id} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="glass-panel" style={{ 
                padding: "1.5rem", 
                transition: "all 0.2s ease-in-out",
                cursor: "pointer",
                borderTop: isBusy ? "4px solid var(--warning)" : "4px solid var(--success)"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1rem" }}>
                  <div style={{ padding: "0.75rem", backgroundColor: "var(--bg-card)", borderRadius: "50%", border: "1px solid var(--border-color)" }}>
                    <User size={24} color="var(--primary)" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0 }}>{eng.full_name}</h3>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.875rem", textTransform: "capitalize" }}>{eng.role}</div>
                  </div>
                </div>

                {isBusy ? (
                  <div style={{ padding: "1rem", backgroundColor: "rgba(245, 158, 11, 0.1)", borderRadius: "var(--radius-md)", display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                    <Activity size={18} color="var(--warning)" style={{ marginTop: "2px" }} />
                    <div>
                      <div style={{ color: "var(--warning)", fontWeight: "bold", fontSize: "0.875rem", marginBottom: "0.25rem" }}>Currently Active</div>
                      {ongoingAllocations.map((alloc: any) => (
                        <div key={alloc.job.id} style={{ fontSize: "0.875rem", color: "var(--text)" }}>
                          Ticket #{alloc.job.ticket_number} <br />
                          <span style={{ color: "var(--text-muted)" }}>{alloc.job.client?.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: "1rem", backgroundColor: "rgba(16, 185, 129, 0.1)", borderRadius: "var(--radius-md)", display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <Briefcase size={18} color="var(--success)" />
                    <div style={{ color: "var(--success)", fontWeight: "bold", fontSize: "0.875rem" }}>Available / Inactive</div>
                  </div>
                )}
              </div>
            </Link>
          );
        })}

        {engineers?.length === 0 && (
          <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "3rem", color: "var(--text-muted)", backgroundColor: "var(--bg-card)", borderRadius: "var(--radius-lg)" }}>
            No engineers found. Add them in the Resource Master.
          </div>
        )}
      </div>
    </div>
  );
}
