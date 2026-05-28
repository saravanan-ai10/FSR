'use client'

import { useState, useRef, useEffect } from 'react'
import { Edit2, X } from 'lucide-react'
import { updateJobDetails } from '@/app/actions/job'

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
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  // Format datetime-local string (YYYY-MM-DDThh:mm)
  const formatForInput = (isoString: string) => {
    if (!isoString) return ''
    const date = new Date(isoString)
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
                  <label>Ticket Number</label>
                  <input type="text" name="ticketNo" required disabled={isPending || !isEditing} defaultValue={job.ticket_number} />
                </div>
                
                <div>
                  <label>Requested Date & Time</label>
                  <input type="datetime-local" name="requestedTime" required disabled={isPending || !isEditing} defaultValue={formatForInput(job.requested_start_time)} />
                </div>

                <div>
                  <label>Job Status</label>
                  <select name="status" required disabled={isPending || !isEditing} defaultValue={job.status}>
                    <option value="scheduled">Scheduled</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="finished">Finished</option>
                  </select>
                </div>

                <div>
                  <label>Client</label>
                  <select name="clientId" required disabled={isPending || !isEditing} defaultValue={job.client_id}>
                    <option value="">Select a Client...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div>
                  <label>Main Contractor</label>
                  <select name="contractorId" required disabled={isPending || !isEditing} defaultValue={job.contractor_id}>
                    <option value="">Select a Contractor...</option>
                    {contractors.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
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
