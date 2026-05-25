'use client';

import { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

export default function GenerateReportButton({ job, logs }: { job: any, logs: any[] }) {
  const [isGenerating, setIsGenerating] = useState(false);

  const formatTime = (timeStr: string) => {
    if (!timeStr) return "Not logged";
    return new Date(timeStr).toLocaleString();
  };

  const generatePDF = async () => {
    setIsGenerating(true);
    try {
      // Create a temporary container
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '-9999px';
      container.style.width = '800px';
      container.style.padding = '40px';
      container.style.backgroundColor = 'white';
      container.style.color = 'black';
      container.style.fontFamily = 'sans-serif';
      document.body.appendChild(container);

      // Construct the HTML for the report
      let logsHtml = '';
      logs.forEach(log => {
        logsHtml += `
          <div style="margin-bottom: 20px; padding: 15px; border: 1px solid #ddd; border-radius: 8px;">
            <h4 style="margin-top: 0; margin-bottom: 15px; color: #333;">Log by ${log.engineer?.full_name}</h4>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 15px;">
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Start from Home:</strong> ${formatTime(log.start_from_home)}</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Onsite Arrival:</strong> ${formatTime(log.onsite_arrival)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Activity Start:</strong> ${formatTime(log.activity_start)}</td>
                <td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Activity End:</strong> ${formatTime(log.activity_end)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0;"><strong>Onsite Depart:</strong> ${formatTime(log.onsite_depart)}</td>
                <td style="padding: 8px 0;"><strong>End Reached Home:</strong> ${formatTime(log.end_reached_home)}</td>
              </tr>
            </table>
            
            <div style="font-size: 14px;">
              <strong>Arrived Serial No:</strong> ${log.arrived_serial_number || job.arrived_serial_number || 'N/A'}<br/><br/>
              <strong>Activity Summary:</strong><br/>
              <div style="padding: 10px; background-color: #f9f9f9; border: 1px solid #eee; margin-top: 5px; white-space: pre-wrap;">${log.summary || job.summary || 'No summary provided.'}</div>
            </div>
          </div>
        `;
      });

      container.innerHTML = `
        <div style="border-bottom: 2px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px;">
          <h1 style="color: #2563eb; margin: 0 0 10px 0;">Field Service Report</h1>
          <h2 style="color: #555; margin: 0;">ERP powered by rapid systemz</h2>
        </div>
        
        <div style="margin-bottom: 30px;">
          <h3 style="background-color: #f3f4f6; padding: 10px; border-radius: 4px; margin-top: 0;">Job Overview</h3>
          <table style="width: 100%; font-size: 14px;">
            <tr>
              <td style="padding: 5px 0;"><strong>Ticket Number:</strong> ${job.ticket_number}</td>
              <td style="padding: 5px 0;"><strong>Status:</strong> <span style="text-transform: capitalize;">${job.status}</span></td>
            </tr>
            <tr>
              <td style="padding: 5px 0;"><strong>Client:</strong> ${job.client?.name}</td>
              <td style="padding: 5px 0;"><strong>Requested Start:</strong> ${formatTime(job.requested_start_time)}</td>
            </tr>
            <tr>
              <td style="padding: 5px 0;"><strong>Main Contractor:</strong> ${job.contractor?.name}</td>
              <td style="padding: 5px 0;"></td>
            </tr>
          </table>
        </div>

        <div>
          <h3 style="background-color: #f3f4f6; padding: 10px; border-radius: 4px;">Execution Logs & Summaries</h3>
          ${logsHtml || "<p>No logs recorded.</p>"}
        </div>
        
        <div style="margin-top: 50px; text-align: center; color: #888; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px;">
          Report generated securely by ERP powered by rapid systemz on ${new Date().toLocaleString()}
        </div>
      `;

      // Wait for fonts to render
      await new Promise(r => setTimeout(r, 100));

      // Render to Canvas
      const canvas = await html2canvas(container, {
        scale: 2, // High resolution
        useCORS: true,
        logging: false
      });

      document.body.removeChild(container);

      // Convert Canvas to PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Service_Report_${job.ticket_number}.pdf`);
      
    } catch (error) {
      console.error("Failed to generate PDF", error);
      alert("Failed to generate PDF. Check console for details.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button 
      onClick={generatePDF} 
      disabled={isGenerating}
      className="btn btn-primary"
      style={{ width: "100%", marginTop: "1.5rem" }}
    >
      {isGenerating ? (
        <><Loader2 size={18} className="animate-spin" /> Generating PDF...</>
      ) : (
        <><FileDown size={18} /> Download Service Report</>
      )}
    </button>
  );
}
