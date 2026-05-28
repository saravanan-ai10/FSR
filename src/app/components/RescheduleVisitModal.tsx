'use client'

import { useState, useRef, useEffect } from 'react'
import { Calendar, Users, X, Check, CalendarClock } from 'lucide-react'
import { scheduleFollowUpVisit } from '@/app/actions/job'

export default function RescheduleVisitModal({
  jobId,
  allEngineers,
  currentAllocations,
}: {
  jobId: string
  allEngineers: any[]
  currentAllocations: any[]
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [visitDate, setVisitDate] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>(
    currentAllocations.map((a: any) => a.engineer?.id).filter(Boolean)
  )
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    setSelectedIds(currentAllocations.map((a: any) => a.engineer?.id).filter(Boolean))
  }, [currentAllocations])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  const toggleEngineer = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(e => e !== id) : [...prev, id]
    )
  }

  const handleSubmit = async () => {
    if (!visitDate) {
      setError('Please select a scheduled date for the follow-up visit.')
      return
    }
    if (selectedIds.length === 0) {
      setError('Please select at least one engineer.')
      return
    }

    setIsPending(true)
    setError(null)

    const formData = new FormData()
    formData.append('jobId', jobId)
    formData.append('visitDate', visitDate)
    selectedIds.forEach(id => formData.append('engineerIds', id))

    const result = await scheduleFollowUpVisit(formData)

    setIsPending(false)
    if (result?.error) {
      setError(result.error)
    } else {
      setSuccess('Follow-up visit scheduled successfully!')
      timeoutRef.current = setTimeout(() => {
        setIsOpen(false)
        setSuccess(null)
      }, 1500)
    }
  }

  return (
    <>
      {/* Current engineers display + button */}
      <div>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem', display: 'block', marginBottom: '0.5rem' }}>
          Allocated Engineers
        </span>
        {currentAllocations?.map((a: any) => (
          <div key={a.engineer?.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '500', marginBottom: '0.25rem', color: 'var(--text-main)' }}>
            <Users size={16} color="var(--primary)" />
            {a.engineer?.full_name}
          </div>
        ))}

        <button
          onClick={() => { setIsOpen(true); setError(null); setSuccess(null) }}
          className="btn btn-outline"
          style={{
            marginTop: '1rem',
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            fontSize: '0.875rem',
            borderColor: 'var(--warning)',
            color: 'var(--warning)',
          }}
        >
          <CalendarClock size={15} />
          Schedule Follow-up Visit
        </button>
      </div>

      {/* Modal Overlay */}
      {isOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 9999,
          backgroundColor: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1rem'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-card)',
            borderRadius: 'var(--radius-lg)',
            padding: '2rem',
            width: '100%',
            maxWidth: '480px',
            boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
            border: '1px solid var(--border-color)'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <CalendarClock size={22} color="var(--warning)" />
                <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Schedule Follow-up Visit</h2>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            {error && (
              <div style={{ color: 'var(--danger)', backgroundColor: 'var(--danger-bg)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.875rem' }}>
                {error}
              </div>
            )}
            {success && (
              <div style={{ color: 'var(--success)', backgroundColor: 'rgba(16,185,129,0.1)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Check size={16} /> {success}
              </div>
            )}

            {/* Date picker */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                <Calendar size={16} /> Scheduled Visit Date & Time
              </label>
              <input
                type="datetime-local"
                value={visitDate}
                onChange={e => setVisitDate(e.target.value)}
                disabled={isPending}
                style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-main)', color: 'var(--text-main)', fontSize: '0.95rem' }}
              />
            </div>

            {/* Engineer selection */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', marginBottom: '0.75rem', fontSize: '0.9rem' }}>
                <Users size={16} /> Assign Engineers for this Visit
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '220px', overflowY: 'auto' }}>
                {allEngineers.map(eng => {
                  const isSelected = selectedIds.includes(eng.id)
                  return (
                    <label
                      key={eng.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '0.75rem',
                        cursor: 'pointer', padding: '0.6rem 0.75rem',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: isSelected ? 'var(--primary-glow)' : 'var(--bg-main)',
                        border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-color)',
                        transition: 'all 0.15s'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleEngineer(eng.id)}
                        disabled={isPending}
                        style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                      />
                      <span style={{ fontSize: '0.9rem', fontWeight: isSelected ? 'bold' : 'normal' }}>
                        {eng.full_name}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                onClick={() => setIsOpen(false)}
                className="btn btn-outline"
                disabled={isPending}
                style={{ flex: 1 }}
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="btn btn-primary"
                disabled={isPending}
                style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              >
                {isPending ? 'Scheduling...' : <><Check size={16} /> Confirm Follow-up</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
