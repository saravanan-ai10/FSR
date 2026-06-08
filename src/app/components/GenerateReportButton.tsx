'use client';

import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileDown, Loader2, X, CheckCircle2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

export default function GenerateReportButton({ job, logs, disabled = false }: { job: any, logs: any[], disabled?: boolean }) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);
  
  const reportRefs = useRef<(HTMLDivElement | null)[]>([]);

  const formatTime = (timeStr: string) => {
    if (!timeStr) return "";
    const date = new Date(timeStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const formatDate = (timeStr: string) => {
    if (!timeStr) return "";
    return new Date(timeStr).toLocaleDateString();
  };

  const calculateHours = (start: string, end: string) => {
    if (!start || !end) return "0 mins";
    const diffMs = new Date(end).getTime() - new Date(start).getTime();
    const diffMinutes = Math.max(0, Math.round(diffMs / (1000 * 60)));
    const hrs = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    
    const hText = hrs > 0 ? `${hrs} hr${hrs > 1 ? 's' : ''}` : '';
    const mText = mins > 0 ? `${mins} min${mins > 1 ? 's' : ''}` : '';
    
    return [hText, mText].filter(Boolean).join(' ') || '0 mins';
  };

  const generatePDF = async () => {
    if (!reportRefs.current || reportRefs.current.length === 0) return;
    setIsGenerating(true);
    
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      
      let pageAdded = false;

      for (let i = 0; i < logs.length; i++) {
        const pageRef = reportRefs.current[i];
        if (!pageRef) continue;
        
        const clone = pageRef.cloneNode(true) as HTMLElement;
        clone.style.width = '800px';
        clone.style.position = 'absolute';
        clone.style.left = '-9999px';
        clone.style.top = '-9999px';
        clone.style.transform = 'none';
        clone.style.margin = '0';
        clone.style.boxShadow = 'none';
        document.body.appendChild(clone);

        await new Promise(r => setTimeout(r, 100)); // wait for rendering

        const canvas = await html2canvas(clone, {
          scale: 2,
          useCORS: true,
          logging: false
        });

        document.body.removeChild(clone);

        const imgData = canvas.toDataURL('image/png');
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        const pageHeight = pdf.internal.pageSize.getHeight();
        
        let heightLeft = pdfHeight;
        let position = 0;
        
        if (pageAdded) {
          pdf.addPage();
        }
        
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
        pageAdded = true;

        while (heightLeft >= 0) {
          position = heightLeft - pdfHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
          heightLeft -= pageHeight;
        }
      }
      
      pdf.save(`Service_Report_${job.ticket_number}.pdf`);
      
    } catch (error) {
      console.error("Failed to generate PDF", error);
      alert("Failed to generate PDF.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Find if ANY log is signed
  const isAnySigned = logs.some(log => log.customer_signature);

  return (
    <div style={{ marginTop: "1.5rem" }}>
      {disabled && (
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginBottom: '0.5rem', fontStyle: 'italic' }}>
          * Report generation will be unlocked once all times and the activity summary are completely filled.
        </div>
      )}
      <button 
        onClick={() => setIsPreviewOpen(true)} 
        disabled={disabled}
        className="btn btn-primary"
        style={{ width: "100%", display: "flex", justifyContent: "center", gap: "0.5rem", opacity: disabled ? 0.5 : 1, cursor: disabled ? 'not-allowed' : 'pointer' }}
      >
        <FileDown size={18} /> Generate Service Report
      </button>

      {isPreviewOpen && mounted && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 9999,
          padding: '2rem 1rem', overflowY: 'auto'
        }}>
          
          <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto 1rem auto', display: 'flex', justifyContent: 'space-between', background: 'var(--bg-main)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <div style={{ fontWeight: 'bold', fontSize: '1.2rem' }}>Report Preview</div>
            <button onClick={() => setIsPreviewOpen(false)} className="btn btn-outline" style={{ padding: '0.25rem 0.5rem' }}>
              <X size={20} />
            </button>
          </div>

          <div style={{ width: '100%', maxWidth: '800px', margin: '0 auto', backgroundColor: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              {!isAnySigned ? (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)' }}>
                  Not yet signed by customer
                </div>
              ) : (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success)', fontWeight: 'bold' }}>
                  <CheckCircle2 size={20} /> Signed by Customer
                </div>
              )}
              
              <button onClick={generatePDF} disabled={isGenerating} className="btn btn-primary" style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                {isGenerating ? <><Loader2 size={18} className="animate-spin" /> Generating...</> : <><FileDown size={18} /> Download PDF</>}
              </button>
            </div>

            {/* The Visual PDF Template (Excel Style) */}
            <div style={{ overflowX: 'auto', backgroundColor: '#e5e7eb', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {logs.map((log, logIndex) => {
                const activitiesList = <div key={0}>1. {log.summary || 'Routine check performed.'}</div>;

                const allPartsMap = new Map();
                if (log.parts_used && log.parts_used.length > 0) {
                  log.parts_used.forEach((part: any) => {
                    if (!allPartsMap.has(part.installed_serial)) {
                      allPartsMap.set(part.installed_serial, part);
                    }
                  });
                } else if (log.arrived_serial_number) {
                  if (!allPartsMap.has(log.arrived_serial_number)) {
                    allPartsMap.set(log.arrived_serial_number, { installed_serial: log.arrived_serial_number, removed_serial: '' });
                  }
                }
                const allParts = Array.from(allPartsMap.values());
                const engineerNames = log.engineer?.full_name || 'N/A';

                return (
                  <div key={log.id} ref={(el) => { if (el) reportRefs.current[logIndex] = el; }} style={{ width: '800px', minHeight: '1000px', backgroundColor: 'white', color: 'black', fontFamily: 'sans-serif', margin: '0 auto', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}>
                    
                    {/* Header */}
                    <div style={{ borderBottom: '2px solid black', padding: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                      <div style={{ position: 'absolute', left: '20px' }}>
                        <img src="/logo.png" alt="Rapid Systemz" style={{ height: '40px' }} />
                      </div>
                      <h2 style={{ margin: 0, fontSize: '24px', letterSpacing: '2px', textDecoration: 'underline' }}>SERVICE REPORT {logs.length > 1 ? `(Day ${logIndex + 1})` : ''}</h2>
                    </div>

                    {/* Job Info Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '2px solid black' }}>
                      <div style={{ borderRight: '1px solid black', padding: '10px' }}>
                        <div style={{ display: 'flex', marginBottom: '5px' }}><strong style={{ width: '130px' }}>Company Name:</strong> <span>{job.client_name || '—'}</span></div>
                        <div style={{ display: 'flex', marginBottom: '5px' }}><strong style={{ width: '130px' }}>Address:</strong> <span>{job.client_address || 'N/A'}</span></div>
                        {job.poc_name && (
                          <div style={{ display: 'flex', marginBottom: '5px' }}><strong style={{ width: '130px' }}>Contact Person:</strong> <span>{job.poc_name}</span></div>
                        )}
                      </div>
                      <div style={{ padding: '10px' }}>
                        <div style={{ display: 'flex', marginBottom: '5px' }}><strong style={{ width: '130px' }}>Date:</strong> <span>{formatDate(log.activity_start || log.updated_at)}</span></div>
                        <div style={{ display: 'flex', marginBottom: '5px' }}><strong style={{ width: '130px' }}>Ticket No:</strong> <span>{job.ticket_number}</span></div>
                        {job.contractor_ticket_number && (
                          <div style={{ display: 'flex', marginBottom: '5px' }}><strong style={{ width: '130px' }}>Contractor Ticket:</strong> <span>{job.contractor_ticket_number}</span></div>
                        )}
                        {job.poc_contact && (
                          <div style={{ display: 'flex', marginBottom: '5px' }}><strong style={{ width: '130px' }}>Contact No/Email:</strong> <span>{job.poc_contact}</span></div>
                        )}
                      </div>
                    </div>

                    {/* Services */}
                    <div style={{ borderBottom: '2px solid black', padding: '10px' }}>
                      <div style={{ display: 'flex', marginBottom: '5px' }}>
                        <strong style={{ width: '200px' }}>TYPE OF SERVICE:</strong> 
                        <span>{job.description || 'Maintenance / Support'}</span>
                      </div>
                    </div>

                    {/* Activities */}
                    <div style={{ borderBottom: '2px solid black', padding: '10px', minHeight: '150px' }}>
                      <h4 style={{ textAlign: 'center', margin: '0 0 10px 0', textDecoration: 'underline' }}>TYPE OF ACTIVITIES PERFORMED</h4>
                      <div style={{ fontSize: '14px', lineHeight: '1.6' }}>
                        {activitiesList}
                      </div>
                    </div>

                    {/* Equipment / Parts Table */}
                    <div style={{ borderBottom: '2px solid black' }}>
                      <div style={{ padding: '5px 10px', borderBottom: '1px solid black', fontWeight: 'bold' }}>Service equipment worked on:</div>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#f3f4f6' }}>
                            <th style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'center' }}>S.No</th>
                            <th style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Description of product</th>
                            <th style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Serial number (Installed)</th>
                            <th style={{ borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Replaced H/W Serial no</th>
                          </tr>
                        </thead>
                        <tbody>
                          {allParts.length === 0 ? (
                            <tr><td colSpan={4} style={{ padding: '10px', textAlign: 'center' }}>No parts recorded.</td></tr>
                          ) : (
                            allParts.map((part, index) => (
                              <tr key={index}>
                                <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'center' }}>{index + 1}</td>
                                <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px' }}>{part.part_name || 'IT Hardware Part'}</td>
                                <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', fontFamily: 'monospace' }}>{part.installed_serial}</td>
                                <td style={{ borderBottom: '1px solid black', padding: '5px', fontFamily: 'monospace' }}>{part.removed_serial || 'N/A (Fresh Install)'}</td>
                              </tr>
                            ))
                          )}
                          {/* Empty padding rows for visual excel effect */}
                          {Array.from({ length: Math.max(0, 3 - allParts.length) }).map((_, i) => (
                            <tr key={'empty'+i}>
                              <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '12px' }}></td>
                              <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '12px' }}></td>
                              <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '12px' }}></td>
                              <td style={{ borderBottom: '1px solid black', padding: '12px' }}></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Engineer Details Table (Only showing this log's times) */}
                    <div style={{ borderBottom: '2px solid black' }}>
                      <div style={{ padding: '5px 10px', borderBottom: '1px solid black', fontWeight: 'bold' }}>Scope of Engineer Details</div>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#f3f4f6' }}>
                            <th style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Engineer</th>
                            <th style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Date</th>
                            <th style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Start Home</th>
                            <th style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Reached Site</th>
                            <th style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Activity Start</th>
                            <th style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Activity End</th>
                            <th style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Leaving Site</th>
                            <th style={{ borderBottom: '1px solid black', padding: '5px', textAlign: 'left' }}>Reached Home</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px' }}>{log.engineer?.full_name}</td>
                            <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px' }}>{formatDate(log.activity_start || log.updated_at)}</td>
                            <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px' }}>{formatTime(log.start_from_home)}</td>
                            <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px' }}>{formatTime(log.onsite_arrival)}</td>
                            <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px' }}>{formatTime(log.activity_start)}</td>
                            <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px' }}>{formatTime(log.activity_end)}</td>
                            <td style={{ borderRight: '1px solid black', borderBottom: '1px solid black', padding: '5px' }}>{formatTime(log.onsite_depart)}</td>
                            <td style={{ borderBottom: '1px solid black', padding: '5px' }}>{formatTime(log.end_reached_home)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Footer Box */}
                    <div style={{ padding: '15px' }}>
                      <div style={{ display: 'flex', gap: '30px', marginBottom: '15px', fontSize: '14px', alignItems: 'center' }}>
                        <strong>Work Status:</strong>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{
                            width: '16px',
                            height: '16px',
                            border: '1px solid black',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            backgroundColor: 'white',
                            color: 'black'
                          }}>
                            {(job.status === 'finished' || job.status === 'completed') && (logIndex === logs.length - 1) ? '✓' : ''}
                          </div>
                          <span>Completed</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{
                            width: '16px',
                            height: '16px',
                            border: '1px solid black',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            fontWeight: 'bold',
                            backgroundColor: 'white',
                            color: 'black'
                          }}>
                            {(job.status !== 'finished' && job.status !== 'completed') || (logIndex < logs.length - 1) ? '✓' : ''}
                          </div>
                          <span>Follow up / Pending</span>
                        </div>
                      </div>
                      
                      {!!log.customer_signature && (
                        <div style={{ marginBottom: '15px', fontSize: '14px', border: '1px solid #ddd', padding: '10px', minHeight: '60px' }}>
                          <strong>For Customer:</strong> The above work has been completed as stated above with satisfaction.<br/>
                          <strong>Rating:</strong> {log.customer_rating ? `${log.customer_rating} / 5 Stars` : 'Not Rated'}<br/>
                          <strong>Remarks, if any:</strong> {log.customer_remarks || ''}
                        </div>
                      )}

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '30px' }}>
                        <div>
                          <div style={{ borderBottom: '1px solid black', paddingBottom: '5px' }}><strong>Engineer Name(s):</strong> {engineerNames}</div>
                          <div style={{ marginTop: '5px', marginBottom: '15px' }}><strong>Date:</strong> {formatDate(log.updated_at)}</div>
                          
                          <div style={{ textAlign: 'center' }}>
                            {!log.engineer_signature ? (
                              <div style={{ height: '80px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', borderBottom: '1px dashed #999', color: '#666', fontStyle: 'italic', paddingBottom: '10px' }}>
                                Not signed by engineer
                              </div>
                            ) : (
                              <>
                                <div style={{ borderBottom: '1px solid black', height: '80px', position: 'relative' }}>
                                  <img src={log.engineer_signature} style={{ height: '70px', position: 'absolute', bottom: '2px', left: '50%', transform: 'translateX(-50%)' }} />
                                </div>
                                <div style={{ marginTop: '5px' }}><strong>Engineer Signature</strong></div>
                              </>
                            )}
                          </div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          {!log.customer_signature ? (
                            <div style={{ height: '80px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', borderBottom: '1px dashed #999', color: '#666', fontStyle: 'italic', paddingBottom: '10px' }}>
                              Signature not required for Follow-up / Pending work
                            </div>
                          ) : (
                            <>
                              <div style={{ borderBottom: '1px solid black', height: '80px', position: 'relative' }}>
                                {log.customer_signature ? (
                                  <img src={log.customer_signature} style={{ height: '70px', position: 'absolute', bottom: '2px', left: '50%', transform: 'translateX(-50%)' }} />
                                ) : (
                                  <span style={{ color: '#ccc', position: 'absolute', bottom: '5px', left: '50%', transform: 'translateX(-50%)' }}>No Signature</span>
                                )}
                              </div>
                              <div style={{ marginTop: '5px' }}><strong>Customer Signature / Co. Stamp</strong></div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
