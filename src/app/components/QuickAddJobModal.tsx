'use client'

import { useState, useEffect, useRef } from 'react'
import { X, Link as LinkIcon } from 'lucide-react'
import { createJob, fetchNextTicketNumber } from '@/app/actions/job'
import DateTimePicker from './DateTimePicker'

interface Resource {
  id: string;
  name?: string;
  full_name?: string;
}

export default function QuickAddJobModal({ 
  contractors, 
  engineers,
  defaultTime,
  defaultEngineerId,
  onClose
}: { 
  clients?: Resource[],
  contractors: Resource[], 
  engineers: Resource[],
  defaultTime: string,
  defaultEngineerId: string,
  onClose: () => void
}) {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [ticketNo, setTicketNo] = useState<string>('')
  const [selectedContractorId, setSelectedContractorId] = useState<string>('')
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    setTicketNo('Loading...')
    fetchNextTicketNumber().then(res => {
      if (res.ticketNo) {
        setTicketNo(res.ticketNo)
      } else {
        setError(res.error || 'Failed to generate ticket number')
        setTicketNo('')
      }
    })
  }, [])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  const formatForInput = (dateString: string) => {
    if (!dateString) return ''
    const date = new Date(dateString)

    // Round to nearest 15 minutes
    const minutes = date.getMinutes()
    const roundedMinutes = Math.round(minutes / 15) * 15
    date.setMinutes(roundedMinutes)
    date.setSeconds(0)
    date.setMilliseconds(0)

    const tzOffset = date.getTimezoneOffset() * 60000
    return (new Date(date.getTime() - tzOffset)).toISOString().slice(0, 16)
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
        onClose()
      }, 1000)
    }
    
    setIsPending(false)
  }

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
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
        
        <form action={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem", textAlign: "left" }}>
          {error && <div style={{ color: "var(--danger)", padding: "0.875rem", backgroundColor: "var(--danger-bg)", borderRadius: "var(--radius-md)", border: "1px solid var(--danger-border)" }}>{error}</div>}
          {success && <div style={{ color: "var(--success)", padding: "0.875rem", backgroundColor: "var(--success-bg)", borderRadius: "var(--radius-md)", border: "1px solid var(--success-border)" }}>{success}</div>}

          {/* Ticket + Time */}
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
              <DateTimePicker name="requestedTime" required disabled={isPending} defaultValue={formatForInput(defaultTime)} />
            </div>
          </div>

          {/* Client Information */}
          <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "1rem" }}>
            <div style={{ marginBottom: "0.75rem" }}>
              <span style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-muted)" }}>
                Client Information
              </span>
            </div>
            <div className="responsive-form-grid">
              <div>
                <label>Client Name</label>
                <input type="text" name="clientName" required disabled={isPending} placeholder="e.g. ABC Corporation" />
              </div>
              <div>
                <label>Client Address</label>
                <input type="text" name="clientAddress" disabled={isPending} placeholder="e.g. 123 Main St, KL" />
              </div>
            </div>
             <div style={{ marginTop: "0.875rem" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
                <LinkIcon size={13} style={{ color: "var(--text-muted)" }} />
                Google Maps Link (Optional)
              </label>
              <input type="url" name="clientMapLink" disabled={isPending} placeholder="https://maps.google.com/..." />
            </div>
            <div className="responsive-form-grid" style={{ marginTop: "0.875rem" }}>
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

          {/* Contractor */}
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

          {/* Description */}
          <div>
            <label>Job Description (Optional)</label>
            <textarea name="description" rows={2} disabled={isPending} placeholder="Enter any specific instructions..." style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-input)', color: 'var(--text-main)', resize: 'vertical', fontFamily: 'inherit', fontSize: '0.875rem' }} />
          </div>

          {/* Engineers */}
          <div>
            <label>Assign Engineers (Hold Ctrl/Cmd to select multiple)</label>
            <select name="engineerIds" multiple required disabled={isPending} style={{ height: "100px" }} defaultValue={[defaultEngineerId]}>
              {engineers.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
            </select>
          </div>

          <button type="submit" className="btn btn-primary" disabled={isPending}>
            {isPending ? 'Allocating...' : 'Allocate Job'}
          </button>
        </form>
      </div>
    </div>
  )
}
