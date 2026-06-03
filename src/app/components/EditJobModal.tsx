'use client'

import { useState, useRef, useEffect } from 'react'
import { Edit2, X } from 'lucide-react'
import { updateJobDetails } from '@/app/actions/job'
import DateTimePicker from './DateTimePicker'

interface Resource {
  id: string;
  name?: string;
  full_name?: string;
}

export default function EditJobModal({ 
  job, 
  clients, 
  contractors, 
  engineers,
  triggerElement
}: { 
  job: any, 
  clients: Resource[], 
  contractors: Resource[], 
  engineers: Resource[],
  triggerElement?: React.ReactNode
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [selectedContractorId, setSelectedContractorId] = useState<string>(job.contractor_id || '')
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    setSelectedContractorId(job.contractor_id || '')
  }, [job])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  // Format datetime-local string (YYYY-MM-DDThh:mm) and round to nearest 15 minutes
  const formatForInput = (isoString: string) => {
    if (!isoString) return ''
    const date = new Date(isoString)
    
    // Round to nearest 15 minutes
    const minutes = date.getMinutes()
    const roundedMinutes = Math.round(minutes / 15) * 15
    date.setMinutes(roundedMinutes)
    date.setSeconds(0)
    date.setMilliseconds(0)

    // Adjust for local timezone offset to display correctly in the input
    const tzOffset = date.getTimezoneOffset() * 60000
    const localISOTime = (new Date(date.getTime() - tzOffset)).toISOString().slice(0, 16)
    return localISOTime
  }

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    
    // Add jobId to formData
    formData.append('jobId', job.id)
    
    const result = await updateJobDetails(formData)
    
    if (result?.error) {
      setError(result.error)
    } else if (result?.success) {
      setSuccess(result.success)
      setIsEditing(false)
      timeoutRef.current = setTimeout(() => {
        setIsOpen(false)
      }, 1500)
    }
    
    setIsPending(false)
  }

  const handleClose = () => {
    setIsOpen(false);
    setIsEditing(false);
    setError(null);
    setSuccess(null);
  };

  const initialEngineers = job.allocations?.map((a: any) => a.engineer?.id) || []

  return (
    <>
      {triggerElement ? (
        <div onClick={(e) => { e.stopPropagation(); setIsOpen(true); setIsEditing(false); }} style={{ display: 'block', cursor: 'pointer' }}>
          {triggerElement}
        </div>
      ) : (
        <button 
          onClick={() => { setIsOpen(true); setIsEditing(false); }}
          title="Edit Job Details" 
          style={{ background: 'none', border: 'none', padding: "0.25rem", color: "var(--primary)", display: "inline-flex", cursor: "pointer" }}
        >
          <Edit2 size={16} />
        </button>
      )}

      {isOpen && (
        <div 
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem'
        }}>
          <div className="glass-panel" style={{ 
            padding: "2rem", 
            width: "100%", 
            maxWidth: "600px", 
            maxHeight: "90vh",
            overflowY: "auto",
            position: 'relative',
            backgroundColor: 'var(--bg-main)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: "1.5rem" }}>{isEditing ? "Edit Job Allocation" : "Job Allocation Details"}</h2>
              <button 
                onClick={handleClose} 
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex', padding: '0.25rem' }}
              >
                <X size={20} />
              </button>
            </div>
            
            <form action={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.5rem", textAlign: "left" }}>
              {error && <div style={{ color: "var(--danger)", padding: "1rem", backgroundColor: "var(--danger-bg)", borderRadius: "var(--radius-md)" }}>{error}</div>}
              {success && <div style={{ color: "var(--success)", padding: "1rem", backgroundColor: "rgba(16, 185, 129, 0.1)", borderRadius: "var(--radius-md)" }}>{success}</div>}

              <div className="responsive-form-grid">
                <div>
                  <label>Rapid Systems Ticket Number</label>
                  <input 
                    type="text" 
                    name="ticketNo" 
                    required 
                    readOnly 
                    style={{ opacity: 0.85, cursor: 'not-allowed', backgroundColor: 'rgba(229, 231, 235, 0.1)' }} 
                    defaultValue={job.ticket_number} 
                  />
                </div>
                
                <div>
                  <label>Requested Date & Time</label>
                  <DateTimePicker name="requestedTime" required disabled={isPending || !isEditing} defaultValue={formatForInput(job.requested_start_time)} />
                </div>

                <div>
                  <label>Job Status</label>
                  <select name="status" required disabled={isPending || !isEditing} defaultValue={job.status}>
                    <option value="scheduled">Scheduled</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="finished">Finished</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div>
                  <label>Client Name</label>
                  <input type="text" name="clientName" required disabled={isPending || !isEditing} defaultValue={job.client_name || ''} placeholder="e.g. ABC Corporation" />
                </div>

                <div>
                  <label>Client Address</label>
                  <input type="text" name="clientAddress" disabled={isPending || !isEditing} defaultValue={job.client_address || ''} placeholder="e.g. 123 Main St, KL" />
                </div>

                <div>
                  <label>Main Contractor</label>
                  <select 
                    name="contractorId" 
                    required 
                    disabled={isPending || !isEditing} 
                    value={selectedContractorId}
                    onChange={(e) => setSelectedContractorId(e.target.value)}
                  >
                    <option value="">Select a Contractor...</option>
                    <option value="self">Self (Rapid Systems Direct Works)</option>
                    {contractors.map(c => {
                      if (c.name?.toLowerCase() === 'self') return null;
                      return <option key={c.id} value={c.id}>{c.name}</option>;
                    })}
                  </select>
                </div>

                {selectedContractorId && selectedContractorId !== 'self' && contractors.find(c => c.id === selectedContractorId)?.name?.toLowerCase() !== 'self' && (
                  <div>
                    <label>Contractor Ticket Number</label>
                    <input 
                      type="text" 
                      name="contractorTicketNo" 
                      required 
                      disabled={isPending || !isEditing} 
                      defaultValue={job.contractor_ticket_number || ''} 
                      placeholder="e.g. T-99238" 
                    />
                  </div>
                )}
              </div>

              <div>
                <label>Google Maps Link (Optional)</label>
                <input type="url" name="clientMapLink" disabled={isPending || !isEditing} defaultValue={job.client_map_link || ''} placeholder="https://maps.google.com/..." />
              </div>

              <div>
                <label>PoC Name (Point of Contact)</label>
                <input type="text" name="pocName" disabled={isPending || !isEditing} defaultValue={job.poc_name || ''} placeholder="e.g. John Doe" />
              </div>

              <div>
                <label>PoC Contact (Phone/Email)</label>
                <input type="text" name="pocContact" disabled={isPending || !isEditing} defaultValue={job.poc_contact || ''} placeholder="e.g. +6012-3456789" />
              </div>

              <div>
                <label>Job Description (Optional)</label>
                <textarea name="description" rows={3} disabled={isPending || !isEditing} defaultValue={job.description || ''} placeholder="Enter any specific instructions or job details here..." style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-main)', color: 'var(--text-main)', resize: 'vertical' }} />
              </div>

              <div>
                <label>Assign Engineers (Hold Ctrl/Cmd to select multiple)</label>
                <select name="engineerIds" multiple required disabled={isPending || !isEditing} style={{ height: "120px" }} defaultValue={initialEngineers}>
                  {engineers.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
                </select>
              </div>

              {!isEditing ? (
                <button type="button" onClick={() => setIsEditing(true)} className="btn btn-primary" style={{ marginTop: "1rem" }}>
                  Edit Details
                </button>
              ) : (
                <div style={{ display: 'flex', gap: '1rem', marginTop: "1rem" }}>
                  <button type="button" onClick={() => setIsEditing(false)} className="btn btn-outline" disabled={isPending} style={{ flex: 1 }}>
                    Discard
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={isPending} style={{ flex: 1 }}>
                    {isPending ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </>
  )
}
