'use client'

import { useState } from 'react'
import { createUser } from '@/app/actions/resource'

export default function AddUserForm({ isOwner }: { isOwner: boolean }) {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    
    const result = await createUser(formData)
    
    if (result?.error) {
      setError(result.error)
    } else if (result?.success) {
      setSuccess(result.success)
      // Reset the form if we had a reference, or just rely on state
    }
    
    setIsPending(false)
  }

  return (
    <form action={handleSubmit} className="glass-panel" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "2rem" }}>
      <h3>Add New User</h3>
      
      {error && <div style={{ color: "var(--danger)" }}>{error}</div>}
      {success && <div style={{ color: "var(--success)" }}>{success}</div>}

      <div>
        <label>Full Name</label>
        <input type="text" name="fullName" required disabled={isPending} />
      </div>

      <div>
        <label>Nickname (Short Name for Grid)</label>
        <input type="text" name="nickname" required disabled={isPending} />
      </div>

      <div>
        <label>Mobile Number</label>
        <input type="text" name="email" placeholder="Enter mobile number" required disabled={isPending} />
      </div>

      <div>
        <label>Password</label>
        <input type="text" name="password" required disabled={isPending} />
      </div>

      <div>
        <label>Role</label>
        <select name="role" required disabled={isPending}>
          <option value="fe">Field Engineer</option>
          <option value="intern">Intern</option>
          {isOwner && <option value="admin">Admin</option>}
        </select>
      </div>

      <button type="submit" className="btn btn-primary" disabled={isPending}>
        {isPending ? 'Creating...' : 'Create User'}
      </button>
    </form>
  )
}
