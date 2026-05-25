'use client'

import { useState } from 'react'
import { createContractor } from '@/app/actions/resource'

export default function AddContractorForm() {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    
    const result = await createContractor(formData)
    
    if (result?.error) {
      setError(result.error)
    } else if (result?.success) {
      setSuccess(result.success)
    }
    
    setIsPending(false)
  }

  return (
    <form action={handleSubmit} className="glass-panel" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "2rem" }}>
      <h3>Add New Contractor</h3>
      
      {error && <div style={{ color: "var(--danger)" }}>{error}</div>}
      {success && <div style={{ color: "var(--success)" }}>{success}</div>}

      <div>
        <label>Contractor Name</label>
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

      <button type="submit" className="btn btn-primary" disabled={isPending}>
        {isPending ? 'Adding...' : 'Add Contractor'}
      </button>
    </form>
  )
}
