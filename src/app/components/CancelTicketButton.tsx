'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Ban, X, AlertTriangle } from 'lucide-react'
import { cancelTicket } from '@/app/actions/job'

export default function CancelTicketButton({ jobId }: { jobId: string }) {
  const router = useRouter()
  const [isConfirming, setIsConfirming] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCancel = async () => {
    setIsPending(true)
    setError(null)
    const result = await cancelTicket(jobId)
    setIsPending(false)
    if (result?.error) {
      setError(result.error)
      setIsConfirming(false)
    } else {
      setIsConfirming(false)
      router.refresh()
    }
  }

  if (!isConfirming) {
    return (
      <button
        onClick={() => setIsConfirming(true)}
        className="btn btn-outline"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          color: 'var(--danger)',
          borderColor: 'var(--danger)',
          marginTop: '0.5rem',
          fontWeight: 'bold',
        }}
      >
        <Ban size={16} />
        Cancel Ticket
      </button>
    )
  }

  return (
    <div style={{
      border: '1px solid var(--danger)',
      borderRadius: 'var(--radius-md)',
      padding: '1rem',
      backgroundColor: 'rgba(239,68,68,0.06)',
      marginTop: '0.5rem'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: 'var(--danger)', fontWeight: 'bold', fontSize: '0.9rem' }}>
        <AlertTriangle size={16} />
        Confirm Cancellation
      </div>
      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 1rem 0' }}>
        Are you sure you want to <strong>cancel this ticket</strong>? This will mark the job status as cancelled. This action cannot be undone.
      </p>
      {error && (
        <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '0.75rem' }}>{error}</div>
      )}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button
          onClick={() => setIsConfirming(false)}
          className="btn btn-outline"
          disabled={isPending}
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
        >
          <X size={14} /> Close
        </button>
        <button
          onClick={handleCancel}
          disabled={isPending}
          className="btn"
          style={{
            flex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.4rem',
            fontSize: '0.85rem',
            backgroundColor: 'var(--danger)',
            color: '#fff',
            border: 'none',
            fontWeight: 'bold'
          }}
        >
          {isPending ? 'Cancelling...' : <><Ban size={14} /> Yes, Cancel Ticket</>}
        </button>
      </div>
    </div>
  )
}
