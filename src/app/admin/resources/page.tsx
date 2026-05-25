import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import AddUserForm from "@/app/components/AddUserForm";
import AddClientForm from "@/app/components/AddClientForm";
import AddContractorForm from "@/app/components/AddContractorForm";
import DeleteUserButton from "@/app/components/DeleteUserButton";
import DeleteResourceButton from "@/app/components/DeleteResourceButton";
import { EditUserModal, EditClientModal, EditContractorModal } from "@/app/components/EditResourceModals";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function ResourceMaster() {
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

  const isOwner = profile.role === "owner";

  // Fetch all resources concurrently
  const [
    { data: users },
    { data: clients },
    { data: contractors }
  ] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }),
    supabase.from("clients").select("*").order("created_at", { ascending: false }),
    supabase.from("contractors").select("*").order("created_at", { ascending: false })
  ]);

  return (
    <div className="container" style={{ paddingTop: "2rem", paddingBottom: "2rem" }}>
      <header className="responsive-header">
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link href="/admin" className="btn btn-outline" style={{ padding: "0.5rem" }}>
            <ArrowLeft size={18} />
          </Link>
          <h1 style={{ margin: 0 }}>Resource Master</h1>
        </div>
      </header>

      <div className="responsive-grid">
        
        {/* Left Column: Forms */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
          <AddUserForm isOwner={isOwner} />
          <AddClientForm />
          <AddContractorForm />
        </div>

        {/* Right Column: Lists */}
        <div style={{ display: "flex", flexDirection: "column", gap: "3rem", minWidth: 0 }}>
          
          {/* Users Table */}
          <section>
            <h2>System Users</h2>
            <div className="glass-panel responsive-table-wrapper">
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
                    <th style={{ padding: "1rem" }}>Name</th>
                    <th style={{ padding: "1rem" }}>Email</th>
                    <th style={{ padding: "1rem" }}>Role</th>
                    <th style={{ padding: "1rem" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users?.map((u) => (
                    <tr key={u.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                      <td style={{ padding: "1rem" }}>{u.full_name}</td>
                      <td style={{ padding: "1rem" }}>{u.email}</td>
                      <td style={{ padding: "1rem", textTransform: "capitalize" }}>
                        <span style={{ 
                          padding: "0.25rem 0.5rem", 
                          backgroundColor: u.role === 'owner' ? "rgba(245, 158, 11, 0.1)" : u.role === 'admin' ? "rgba(139, 92, 246, 0.1)" : "var(--primary-glow)", 
                          color: u.role === 'owner' ? "var(--warning)" : u.role === 'admin' ? "var(--secondary)" : "var(--primary)",
                          borderRadius: "var(--radius-sm)", 
                          fontSize: "0.75rem" 
                        }}>
                          {u.role}
                        </span>
                      </td>
                      <td style={{ padding: "1rem" }}>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <EditUserModal user={u} isOwner={isOwner} />
                          <DeleteUserButton userId={u.id} role={u.role} isOwner={isOwner} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Clients Table */}
          <section>
            <h2>Clients</h2>
            <div className="glass-panel responsive-table-wrapper">
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
                    <th style={{ padding: "1rem" }}>Name</th>
                    <th style={{ padding: "1rem" }}>Email</th>
                    <th style={{ padding: "1rem" }}>Phone</th>
                    <th style={{ padding: "1rem" }}>Address / Location</th>
                    <th style={{ padding: "1rem" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients?.length === 0 && <tr><td colSpan={5} style={{ padding: "1rem", textAlign: "center" }}>No clients added.</td></tr>}
                  {clients?.map((c) => (
                    <tr key={c.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                      <td style={{ padding: "1rem", fontWeight: "bold" }}>{c.name}</td>
                      <td style={{ padding: "1rem", color: "var(--text-muted)" }}>{c.contact_email || '-'}</td>
                      <td style={{ padding: "1rem", color: "var(--text-muted)" }}>{c.contact_phone || '-'}</td>
                      <td style={{ padding: "1rem", color: "var(--text-muted)", maxWidth: '200px' }}>
                        <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={c.address}>{c.address || '-'}</div>
                        {c.google_map_location && (
                          <a href={c.google_map_location} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary)', fontSize: '0.75rem', display: 'block', marginTop: '0.25rem' }}>View Map</a>
                        )}
                      </td>
                      <td style={{ padding: "1rem" }}>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <EditClientModal client={c} />
                          <DeleteResourceButton id={c.id} type="client" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Contractors Table */}
          <section>
            <h2>Main Contractors</h2>
            <div className="glass-panel responsive-table-wrapper">
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-color)" }}>
                    <th style={{ padding: "1rem" }}>Name</th>
                    <th style={{ padding: "1rem" }}>Email</th>
                    <th style={{ padding: "1rem" }}>Phone</th>
                    <th style={{ padding: "1rem" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contractors?.length === 0 && <tr><td colSpan={4} style={{ padding: "1rem", textAlign: "center" }}>No contractors added.</td></tr>}
                  {contractors?.map((c) => (
                    <tr key={c.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                      <td style={{ padding: "1rem", fontWeight: "bold" }}>{c.name}</td>
                      <td style={{ padding: "1rem", color: "var(--text-muted)" }}>{c.contact_email || '-'}</td>
                      <td style={{ padding: "1rem", color: "var(--text-muted)" }}>{c.contact_phone || '-'}</td>
                      <td style={{ padding: "1rem" }}>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <EditContractorModal contractor={c} />
                          <DeleteResourceButton id={c.id} type="contractor" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
