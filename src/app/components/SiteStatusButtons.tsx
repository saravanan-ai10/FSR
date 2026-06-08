'use client'

import { useState } from 'react'
import { MapPin, LogOut, Loader2, X, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { updateEngineerSiteStatus } from '@/app/actions/execution'

export default function SiteStatusButtons({
  jobId,
  currentStatus,
}: {
  jobId: string
  currentStatus: string | null
}) {
  const [status, setStatus] = useState<string>(currentStatus || 'free')
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmingStatus, setConfirmingStatus] = useState<'onsite' | 'free' | null>(null)

  const isOnsite = status === 'onsite'

  const handleStatusChange = async (newStatus: 'onsite' | 'free') => {
    setIsPending(true)
    setError(null)
    const result = await updateEngineerSiteStatus(jobId, newStatus)
    setIsPending(false)
    setConfirmingStatus(null)
    if (result?.error) {
      setError(result.error)
    } else {
      setStatus(newStatus)
      if (newStatus === 'onsite') {
        window.dispatchEvent(new CustomEvent('engineer-reached-site', {
          detail: { timestamp: new Date().toISOString() }
        }))
      } else if (newStatus === 'free') {
        window.dispatchEvent(new CustomEvent('engineer-left-site', {
          detail: { timestamp: new Date().toISOString() }
        }))
      }
    }
  }

  return (
    <div style={{
      border: '1px solid var(--border-color)',
      borderRadius: 'var(--radius-md)',
      overflow: 'hidden',
      backgroundColor: 'var(--bg-main)',
    }}>
      {/* Header */}
      <div style={{
        padding: '0.75rem 1rem',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Site Presence</span>
        <span style={{
          padding: '0.2rem 0.65rem',
          borderRadius: '999px',
          fontSize: '0.75rem',
          fontWeight: 'bold',
          backgroundColor: isOnsite ? 'rgba(16,185,129,0.15)' : 'rgba(148,163,184,0.15)',
          color: isOnsite ? 'var(--success)' : 'var(--text-muted)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.3rem',
        }}>
          <span style={{
            width: '7px', height: '7px', borderRadius: '50%',
            backgroundColor: isOnsite ? 'var(--success)' : 'var(--text-muted)',
            display: 'inline-block',
            animation: isOnsite ? 'pulse 1.5s infinite' : 'none',
          }} />
          {isOnsite ? 'On-site' : 'Off-site'}
        </span>
      </div>

      {/* Buttons */}
      {!confirmingStatus && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0' }}>
          <button
            disabled={isPending || isOnsite}
            onClick={() => setConfirmingStatus('onsite')}
            style={{
              padding: '0.9rem 0.5rem',
              border: 'none',
              borderRight: '1px solid var(--border-color)',
              cursor: isOnsite ? 'default' : 'pointer',
              backgroundColor: isOnsite ? 'rgba(16,185,129,0.1)' : 'var(--bg-card)',
              color: isOnsite ? 'var(--success)' : 'var(--text-main)',
              fontWeight: isOnsite ? 'bold' : 'normal',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              transition: 'background 0.2s',
            }}
          >
            {isPending && !isOnsite ? (
              <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <MapPin size={20} color={isOnsite ? 'var(--success)' : 'var(--text-muted)'} />
            )}
            Reached Site
          </button>

          <button
            disabled={isPending || !isOnsite}
            onClick={() => setConfirmingStatus('free')}
            style={{
              padding: '0.9rem 0.5rem',
              border: 'none',
              cursor: !isOnsite ? 'default' : 'pointer',
              backgroundColor: !isOnsite ? 'rgba(239,68,68,0.06)' : 'var(--bg-card)',
              color: !isOnsite ? 'var(--danger)' : 'var(--text-main)',
              fontWeight: !isOnsite ? 'bold' : 'normal',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.82rem',
              transition: 'background 0.2s',
            }}
          >
            {isPending && isOnsite ? (
              <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <LogOut size={20} color={!isOnsite ? 'var(--danger)' : 'var(--text-muted)'} />
            )}
            Leaving Site
          </button>
        </div>
      )}

      {confirmingStatus && (
        <div style={{
          padding: '1rem',
          backgroundColor: confirmingStatus === 'onsite' ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)',
          borderTop: 'none',
          borderBottom: 'none'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            marginBottom: '0.5rem',
            color: confirmingStatus === 'onsite' ? 'var(--success)' : 'var(--danger)',
            fontWeight: 'bold',
            fontSize: '0.85rem'
          }}>
            <AlertTriangle size={15} />
            Confirm Site Presence Change
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 1rem 0', lineHeight: '1.4' }}>
            {confirmingStatus === 'onsite'
              ? "Are you sure you have reached the site? This will capture your arrival time."
              : "Are you sure you are leaving the site? This will capture your departure time."}
          </p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => setConfirmingStatus(null)}
              className="btn btn-outline"
              disabled={isPending}
              style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.8rem', padding: '0.4rem' }}
            >
              <X size={13} /> Cancel
            </button>
            <button
              type="button"
              onClick={() => handleStatusChange(confirmingStatus)}
              disabled={isPending}
              className="btn"
              style={{
                flex: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem',
                fontSize: '0.8rem',
                padding: '0.4rem',
                backgroundColor: confirmingStatus === 'onsite' ? 'var(--success)' : 'var(--danger)',
                color: '#fff',
                border: 'none',
                fontWeight: 'bold'
              }}
            >
              {isPending ? 'Saving...' : <><CheckCircle2 size={13} /> Yes, Confirm</>}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div style={{ padding: '0.5rem 1rem', fontSize: '0.78rem', color: 'var(--danger)', borderTop: '1px solid var(--border-color)' }}>
          {error}
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
