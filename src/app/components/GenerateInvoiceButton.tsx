'use client'

import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Receipt, X, Download } from 'lucide-react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import Image from 'next/image'
import { formatSGTDate } from '@/utils/timezone'

export default function GenerateInvoiceButton({ job, logs }: { job: any, logs: any[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [mounted, setMounted] = useState(false)
  
  useEffect(() => {
    setMounted(true)
  }, [])
  
  // Billing States
  const [billingMode, setBillingMode] = useState<'hourly' | 'fixed'>('hourly')
  const [hourlyRate, setHourlyRate] = useState(150) // Default $150/hr
  const [fixedPrice, setFixedPrice] = useState(1000)

  const invoiceRef = useRef<HTMLDivElement>(null)

  // Calculate times
  const getHours = (start: string | null, end: string | null) => {
    if (!start || !end) return 0;
    const diffMs = new Date(end).getTime() - new Date(start).getTime();
    return Math.max(0, diffMs / (1000 * 60 * 60)); 
  };

  const formatDuration = (hoursDecimal: number) => {
    const totalMinutes = Math.round(hoursDecimal * 60);
    const hrs = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    
    const hText = hrs > 0 ? `${hrs} hr${hrs > 1 ? 's' : ''}` : '';
    const mText = mins > 0 ? `${mins} min${mins > 1 ? 's' : ''}` : '';
    
    return [hText, mText].filter(Boolean).join(' ') || '0 mins';
  };

  const totalOnsiteHours = logs.reduce((total, log) => total + getHours(log.onsite_arrival, log.onsite_depart), 0);
  
  const subtotal = billingMode === 'hourly' 
    ? (totalOnsiteHours * hourlyRate) 
    : fixedPrice;
    
  const tax = subtotal * 0.10; // 10% example tax
  const totalDue = subtotal + tax;

  const handleGeneratePDF = async () => {
    if (!invoiceRef.current) return;
    setIsGenerating(true);

    try {
      const element = invoiceRef.current;
      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Invoice_${job.ticket_number}.pdf`);
    } catch (error) {
      console.error('Failed to generate invoice PDF', error);
      alert('Failed to generate invoice. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        className="btn btn-primary"
        style={{ width: "100%", marginTop: "1rem" }}
      >
        <Receipt size={18} />
        Generate Invoice
      </button>

      {isOpen && mounted && createPortal(
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          display: "flex", justifyContent: "center", alignItems: "center",
          zIndex: 100, padding: "1rem"
        }}>
          <div className="glass-panel" style={{ 
            backgroundColor: "var(--bg-main)", 
            width: "100%", maxWidth: "800px", 
            maxHeight: "90vh", overflowY: "auto",
            display: "flex", flexDirection: "column"
          }}>
            
            {/* Header / Controls */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1.5rem", borderBottom: "1px solid var(--border-color)", backgroundColor: "var(--bg-surface)" }}>
              <h2 style={{ margin: 0 }}>Invoice Configuration</h2>
              <button onClick={() => setIsOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
                <X size={24} />
              </button>
            </div>

            <div className="responsive-grid" style={{ padding: "1.5rem", gap: "2rem" }}>
              
              {/* Left Side: Controls */}
              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', fontWeight: "bold" }}>Billing Mode</label>
                  <select 
                    value={billingMode} 
                    onChange={(e) => setBillingMode(e.target.value as any)}
                    style={{ width: '100%' }}
                  >
                    <option value="hourly">Hourly Rate</option>
                    <option value="fixed">Fixed Price</option>
                  </select>
                </div>

                {billingMode === 'hourly' ? (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', fontWeight: "bold" }}>Hourly Rate ($)</label>
                    <input 
                      type="number" 
                      value={hourlyRate} 
                      onChange={(e) => setHourlyRate(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                    <div style={{ marginTop: "0.5rem", fontSize: "0.875rem", color: "var(--text-muted)" }}>
                      Total Onsite Hours: <strong>{formatDuration(totalOnsiteHours)} ({totalOnsiteHours.toFixed(2)} hrs)</strong>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', fontWeight: "bold" }}>Fixed Price ($)</label>
                    <input 
                      type="number" 
                      value={fixedPrice} 
                      onChange={(e) => setFixedPrice(Number(e.target.value))}
                      style={{ width: '100%' }}
                    />
                  </div>
                )}

                <button 
                  onClick={handleGeneratePDF}
                  className="btn btn-primary"
                  disabled={isGenerating}
                  style={{ marginTop: "1rem", backgroundColor: "var(--success)", borderColor: "var(--success)" }}
                >
                  <Download size={18} />
                  {isGenerating ? 'Generating PDF...' : 'Download Invoice PDF'}
                </button>
              </div>

              {/* Right Side: Invoice Preview */}
              <div style={{ backgroundColor: "#e2e8f0", padding: "1rem", borderRadius: "var(--radius-md)", display: "flex", justifyContent: "center" }}>
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "0.5rem", textTransform: "uppercase", fontWeight: "bold" }}>Live Preview (A4)</div>
                  
                  {/* Container to restrict the space taken by the scaled child */}
                  <div style={{ width: "105mm", height: "148.5mm", overflow: "hidden", borderRadius: "4px", boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)" }}>
                    {/* INVOICE TEMPLATE (This is what gets captured by html2canvas) */}
                    <div ref={invoiceRef} style={{ 
                      backgroundColor: "white", 
                      width: "210mm", minHeight: "297mm", 
                      padding: "40px", 
                      boxSizing: "border-box",
                      color: "#000",
                      fontFamily: "sans-serif",
                      transform: "scale(0.5)",
                      transformOrigin: "top left",
                    }}>
                  
                  {/* Header */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "2px solid #0f172a", paddingBottom: "20px", marginBottom: "30px" }}>
                    <div>
                      <Image src="/logo.png" alt="The Intellect" width={180} height={40} style={{ objectFit: "contain", marginBottom: "10px" }} priority />
                      <div style={{ color: "#64748b", fontSize: "14px", lineHeight: "1.5" }}>
                        123 Datacenter Avenue<br/>
                        Tech District, Silicon Valley<br/>
                        billing@rapidsystemz.com
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <h1 style={{ margin: "0 0 10px 0", fontSize: "36px", color: "#0f172a", textTransform: "uppercase" }}>INVOICE</h1>
                      <div style={{ fontSize: "14px", color: "#64748b" }}>
                        <strong>Invoice #:</strong> INV-{job.ticket_number}<br/>
                        <strong>Date:</strong> {formatSGTDate(new Date().toISOString())}<br/>
                        <strong>Due Date:</strong> {formatSGTDate(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString())}
                      </div>
                    </div>
                  </div>

                  {/* Bill To */}
                  <div style={{ marginBottom: "40px" }}>
                    <div style={{ fontWeight: "bold", fontSize: "14px", color: "#64748b", textTransform: "uppercase", marginBottom: "10px" }}>Bill To:</div>
                    <h3 style={{ margin: "0 0 5px 0", color: "#0f172a" }}>{job.client_name || '—'}</h3>
                    {job.client_address && <div style={{ fontSize: "14px", color: "#64748b" }}>{job.client_address}</div>}
                  </div>

                  {/* Ticket Details */}
                  <div style={{ backgroundColor: "#f8fafc", padding: "15px", borderRadius: "8px", marginBottom: "30px", fontSize: "14px" }}>
                    <strong>Job Reference:</strong> Ticket #{job.ticket_number}
                    {job.contractor_ticket_number && ` (Contractor Ticket: #${job.contractor_ticket_number})`}<br/>
                    <strong>Service Date:</strong> {formatSGTDate(job.requested_start_time)}
                  </div>

                  {/* Line Items */}
                  <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "40px" }}>
                    <thead>
                      <tr style={{ backgroundColor: "#0f172a", color: "white" }}>
                        <th style={{ padding: "12px", textAlign: "left", fontSize: "14px" }}>Description</th>
                        <th style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>Quantity/Hours</th>
                        <th style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>Rate</th>
                        <th style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {billingMode === 'hourly' ? (
                        <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                          <td style={{ padding: "12px", fontSize: "14px" }}>
                            <strong>Onsite Technical Services ({formatDuration(totalOnsiteHours)})</strong><br/>
                            <span style={{ color: "#64748b", fontSize: "12px" }}>Professional field service and datacenter maintenance</span>
                          </td>
                          <td style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>{totalOnsiteHours.toFixed(2)}</td>
                          <td style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>${hourlyRate.toFixed(2)}</td>
                          <td style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>${subtotal.toFixed(2)}</td>
                        </tr>
                      ) : (
                        <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                          <td style={{ padding: "12px", fontSize: "14px" }}>
                            <strong>Fixed Price Service Agreement</strong><br/>
                            <span style={{ color: "#64748b", fontSize: "12px" }}>Ticket #{job.ticket_number} completion</span>
                          </td>
                          <td style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>1.00</td>
                          <td style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>${fixedPrice.toFixed(2)}</td>
                          <td style={{ padding: "12px", textAlign: "right", fontSize: "14px" }}>${subtotal.toFixed(2)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>

                  {/* Totals */}
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <div style={{ width: "300px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", fontSize: "14px" }}>
                        <span>Subtotal:</span>
                        <span>${subtotal.toFixed(2)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", fontSize: "14px", borderBottom: "1px solid #e2e8f0" }}>
                        <span>Tax (10%):</span>
                        <span>${tax.toFixed(2)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", fontSize: "18px", fontWeight: "bold", color: "#0f172a" }}>
                        <span>Total Due:</span>
                        <span>${totalDue.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div style={{ marginTop: "60px", paddingTop: "20px", borderTop: "1px solid #e2e8f0", textAlign: "center", color: "#64748b", fontSize: "12px" }}>
                    Thank you for your business. Payment is due within 14 days of invoice date.<br/>
                    Please make checks payable to The Intellect.
                  </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>,
        document.body
      )}
    </>
  )
}
