'use client'

import { useState, useRef, useEffect } from 'react'
import { createJob } from '@/app/actions/job'

interface Resource {
  id: string;
  name?: string;
  full_name?: string;
}

export default function AddJobForm({ clients, contractors, engineers }: { clients: Resource[], contractors: Resource[], engineers: Resource[] }) {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    
    const result = await createJob(formData)
    
    if (result?.error) {
      setError(result.error)
    } else if (result?.success) {
      setSuccess(result.success)
      // Note: We'd typically clear the form here, but the user might just navigate away
      timeoutRef.current = setTimeout(() => setIsExpanded(false), 1500)
    }
    
    setIsPending(false)
  }

  if (!isExpanded) {
    return (
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "1rem" }}>
        <button onClick={() => setIsExpanded(true)} className="btn btn-primary">
          + Create New Job
        </button>
      </div>
    )
  }

  return (
    <div className="glass-panel" style={{ padding: "2rem", display: "flex", flexDirection: "column", gap: "1.5rem", marginBottom: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0 }}>Allocate New Job</h2>
        <button onClick={() => setIsExpanded(false)} className="btn btn-outline" style={{ padding: "0.25rem 0.75rem", fontSize: "0.875rem" }}>
          Cancel
        </button>
      </div>
      
      <form action={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {error && <div style={{ color: "var(--danger)", padding: "1rem", backgroundColor: "var(--danger-bg)", borderRadius: "var(--radius-md)" }}>{error}</div>}
        {success && <div style={{ color: "var(--success)", padding: "1rem", backgroundColor: "rgba(16, 185, 129, 0.1)", borderRadius: "var(--radius-md)" }}>{success}</div>}

        <div className="responsive-form-grid">
          <div>
            <label>Ticket Number</label>
            <input type="text" name="ticketNo" required disabled={isPending} placeholder="e.g. 02036882" />
          </div>
          
          <div>
            <label>Requested Date & Time</label>
            <input type="datetime-local" name="requestedTime" required disabled={isPending} />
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
          <select name="engineerIds" multiple required disabled={isPending} style={{ height: "120px" }}>
            {engineers.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
        </div>

        <button type="submit" className="btn btn-primary" disabled={isPending} style={{ marginTop: "1rem" }}>
          {isPending ? 'Allocating...' : 'Allocate Job'}
        </button>
      </form>
    </div>
  )
}
