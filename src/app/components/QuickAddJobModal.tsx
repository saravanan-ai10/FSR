'use client'

import { useState, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { createJob } from '@/app/actions/job'

interface Resource {
  id: string;
  name?: string;
  full_name?: string;
}

export default function QuickAddJobModal({ 
  clients, 
  contractors, 
  engineers,
  defaultTime,
  defaultEngineerId,
  onClose
}: { 
  clients: Resource[], 
  contractors: Resource[], 
  engineers: Resource[],
  defaultTime: string,
  defaultEngineerId: string,
  onClose: () => void
}) {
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
  const formatForInput = (dateString: string) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const tzOffset = date.getTimezoneOffset() * 60000
    const localISOTime = (new Date(date.getTime() - tzOffset)).toISOString().slice(0, 16)
    return localISOTime
  }

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    
    const result = await createJob(formData)
    
    if (result?.error) {
      setError(result.error)
    } else if (result?.success) {
      setSuccess(result.success)
      timeoutRef.current = setTimeout(() => {
        onClose();
        // Since we are in a client component, and the job was created via server action,
        // the server action calls revalidatePath, which will refresh the grid automatically!
      }, 1000)
    }
    
    setIsPending(false)
  }

  return (
    <div style={{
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
          <h2 style={{ margin: 0, fontSize: "1.5rem" }}>Quick Allocate Job</h2>
          <button 
            onClick={onClose} 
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
              <input type="text" name="ticketNo" required disabled={isPending} placeholder="e.g. 02036882" />
            </div>
            
            <div>
              <label>Requested Date & Time</label>
              <input type="datetime-local" name="requestedTime" required disabled={isPending} defaultValue={formatForInput(defaultTime)} />
            </div>

            <div>
              <label>Client</label>
              <select name="clientId" required disabled={isPending}>
                <option value="">Select a Client...</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div>
              <label>Main Contractor</label>
              <select name="contractorId" required disabled={isPending}>
                <option value="">Select a Contractor...</option>
                {contractors.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label>Job Description (Optional)</label>
            <textarea name="description" rows={3} disabled={isPending} placeholder="Enter any specific instructions or job details here..." style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-main)', color: 'var(--text-main)', resize: 'vertical' }} />
          </div>

          <div>
            <label>Assign Engineers (Hold Ctrl/Cmd to select multiple)</label>
            <select name="engineerIds" multiple required disabled={isPending} style={{ height: "120px" }} defaultValue={[defaultEngineerId]}>
              {engineers.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={isPending} style={{ marginTop: "1rem" }}>
            {isPending ? 'Allocating...' : 'Allocate Job'}
          </button>
        </form>
      </div>
    </div>
  )
}
