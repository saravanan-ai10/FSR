'use client'

import { useState } from 'react'
import { createClientRecord } from '@/app/actions/resource'

export default function AddClientForm() {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    
    const result = await createClientRecord(formData)
    
    if (result?.error) {
      setError(result.error)
    } else if (result?.success) {
      setSuccess(result.success)
    }
    
    setIsPending(false)
  }

  return (
    <form action={handleSubmit} className="glass-panel" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "2rem" }}>
      <h3>Add New Client</h3>
      
      {error && <div style={{ color: "var(--danger)" }}>{error}</div>}
      {success && <div style={{ color: "var(--success)" }}>{success}</div>}

      <div>
        <label>Client Name</label>
        <input type="text" name="name" required disabled={isPending} />
      </div>

      <div>
        <label>Contact Email (Optional)</label>
        <input type="email" name="email" disabled={isPending} />
      </div>

      <div>
        <label>Contact Phone (Optional)</label>
        <input type="text" name="phone" disabled={isPending} />
      </div>

      <div>
        <label>Address (Optional)</label>
        <textarea name="address" rows={2} disabled={isPending} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-main)', color: 'var(--text-main)', resize: 'vertical' }} />
      </div>

      <div>
        <label>Google Map Link (Optional)</label>
        <input type="url" name="googleMapLocation" placeholder="e.g. https://maps.google.com/..." disabled={isPending} />
      </div>

      <button type="submit" className="btn btn-primary" disabled={isPending}>
        {isPending ? 'Adding...' : 'Add Client'}
      </button>
    </form>
  )
}
