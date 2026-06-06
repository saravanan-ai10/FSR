'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, ShieldCheck, X, AlertTriangle } from 'lucide-react'
import { lockTicket } from '@/app/actions/job'

export default function LockTicketButton({ jobId }: { jobId: string }) {
  const router = useRouter()
  const [isConfirming, setIsConfirming] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleLock = async () => {
    setIsPending(true)
    setError(null)
    const result = await lockTicket(jobId)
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
        className="btn"
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          backgroundColor: '#1e293b',
          color: '#fff',
          border: '1px solid #334155',
          marginTop: '0.5rem',
          fontWeight: 'bold',
        }}
      >
        <Lock size={16} />
        Lock & Complete Ticket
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
        Confirm Lock
      </div>
      <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '0 0 1rem 0' }}>
        This will <strong>permanently lock</strong> the ticket. Engineers will no longer be able to edit or add to this record. This cannot be undone.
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
          <X size={14} /> Cancel
        </button>
        <button
          onClick={handleLock}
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
          {isPending ? 'Locking...' : <><ShieldCheck size={14} /> Yes, Lock Ticket</>}
        </button>
      </div>
    </div>
  )
}
