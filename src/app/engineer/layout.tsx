import EngineerSidebar from "@/app/components/EngineerSidebar";

export default function EngineerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="admin-layout">
      <EngineerSidebar />
      <main className="admin-main animate-fade-in">
        {children}
      </main>
    </div>
  );
}
