'use client'

import { Download } from 'lucide-react'
import { formatSGTDate, formatSGTDisplay } from '@/utils/timezone'

export default function ExportCsvButton({ data }: { data: any[] }) {
  const handleExport = () => {
    if (!data || data.length === 0) return;

    // Define the headers based on our detailed table
    const headers = ['Date', 'Ticket', 'Status', 'Client', 'Contractor', 'Engineer', 'Total Time', 'Onsite Time'];
    
    // Map data to rows
    const rows = data.map(row => [
      formatSGTDate(row.start_from_home),
      `#${row.ticket_number}`,
      row.status,
      `"${row.client_name}"`, // Quote strings that might have commas
      `"${row.contractor_name}"`,
      `"${row.engineer?.full_name || ''}"`,
      `"${row.total_duration || `${row.total_hours} hrs`}"`,
      `"${row.onsite_duration || `${row.onsite_hours} hrs`}"`
    ]);

    // Combine headers and rows
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    // Create a blob and trigger download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `ERP_Report_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <button 
      onClick={handleExport}
      className="btn btn-outline" 
      style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
      disabled={!data || data.length === 0}
    >
      <Download size={16} /> Export to CSV
    </button>
  );
}
