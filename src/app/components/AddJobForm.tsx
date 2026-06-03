'use client'

import { useState, useRef, useEffect } from 'react'
import { createJob, fetchNextTicketNumber } from '@/app/actions/job'
import { MapPin, Link as LinkIcon } from 'lucide-react'
import DateTimePicker from './DateTimePicker'

interface Resource {
  id: string;
  name?: string;
  full_name?: string;
}

export default function AddJobForm({ contractors, engineers }: { clients?: Resource[], contractors: Resource[], engineers: Resource[] }) {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [ticketNo, setTicketNo] = useState<string>('')
  const [selectedContractorId, setSelectedContractorId] = useState<string>('')
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (isExpanded) {
      setTicketNo('Loading...')
      fetchNextTicketNumber().then(res => {
        if (res.ticketNo) {
          setTicketNo(res.ticketNo)
        } else {
          setError(res.error || 'Failed to generate ticket number')
          setTicketNo('')
        }
      })
    }
  }, [isExpanded])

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
        {error && <div style={{ color: "var(--danger)", padding: "1rem", backgroundColor: "var(--danger-bg)", borderRadius: "var(--radius-md)", border: "1px solid var(--danger-border)" }}>{error}</div>}
        {success && <div style={{ color: "var(--success)", padding: "1rem", backgroundColor: "var(--success-bg)", borderRadius: "var(--radius-md)", border: "1px solid var(--success-border)" }}>{success}</div>}

        {/* Row 1: Ticket + Time */}
        <div className="responsive-form-grid">
          <div>
            <label>Rapid Systems Ticket Number</label>
            <input 
              type="text" 
              name="ticketNo" 
              value={ticketNo} 
              readOnly 
              required 
              style={{ opacity: 0.85, cursor: 'not-allowed', backgroundColor: 'rgba(229, 231, 235, 0.1)' }} 
              placeholder="Generating ticket..." 
            />
          </div>
          <div>
            <label>Requested Date &amp; Time</label>
            <DateTimePicker name="requestedTime" required disabled={isPending} />
          </div>
        </div>

        {/* Row 2: Client details */}
        <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1.25rem" }}>
          <div style={{ marginBottom: "0.875rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-muted)" }}>Client Information</span>
          </div>
          <div className="responsive-form-grid">
            <div>
              <label>Client Name</label>
              <input type="text" name="clientName" required disabled={isPending} placeholder="e.g. ABC Corporation" />
            </div>
            <div>
              <label>Client Address</label>
              <input type="text" name="clientAddress" disabled={isPending} placeholder="e.g. 123 Main St, Kuala Lumpur" />
            </div>
          </div>
          <div style={{ marginTop: "1rem" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
              <LinkIcon size={13} style={{ color: "var(--text-muted)" }} />
              Google Maps Link (Optional)
            </label>
            <input type="url" name="clientMapLink" disabled={isPending} placeholder="https://maps.google.com/..." />
          </div>
          <div className="responsive-form-grid" style={{ marginTop: "1rem" }}>
            <div>
              <label>PoC Name (Point of Contact)</label>
              <input type="text" name="pocName" disabled={isPending} placeholder="e.g. John Doe" />
            </div>
            <div>
              <label>PoC Contact (Phone/Email)</label>
              <input type="text" name="pocContact" disabled={isPending} placeholder="e.g. +6012-3456789" />
            </div>
          </div>
        </div>

        {/* Row 3: Contractor */}
        <div className="responsive-form-grid">
          <div>
            <label>Main Contractor</label>
            <select 
              name="contractorId" 
              required 
              disabled={isPending} 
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
                disabled={isPending} 
                placeholder="e.g. T-99238" 
              />
            </div>
          )}
        </div>

        {/* Row 4: Description */}
        <div>
          <label>Job Description (Optional)</label>
          <textarea name="description" rows={3} disabled={isPending} placeholder="Enter any specific instructions or job details..." style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-input)', color: 'var(--text-main)', resize: 'vertical', fontFamily: 'inherit', fontSize: '0.875rem' }} />
        </div>

        {/* Row 5: Engineers */}
        <div>
          <label>Assign Engineers (Hold Ctrl/Cmd to select multiple)</label>
          <select name="engineerIds" multiple required disabled={isPending} style={{ height: "120px" }}>
            {engineers.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
        </div>

        <button type="submit" className="btn btn-primary" disabled={isPending} style={{ marginTop: "0.5rem" }}>
          {isPending ? 'Allocating...' : 'Allocate Job'}
        </button>
      </form>
    </div>
  )
}
