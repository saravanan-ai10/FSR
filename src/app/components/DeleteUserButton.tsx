'use client'

import { useState } from 'react'
import { deleteUser } from '@/app/actions/resource'

export default function DeleteUserButton({ userId, role, isOwner }: { userId: string, role: string, isOwner: boolean }) {
  const [isPending, setIsPending] = useState(false)

  // Only Owners can delete Admins. Admins cannot delete Owners or Admins.
  const canDelete = isOwner || (role !== 'owner' && role !== 'admin')
  
  if (!canDelete || role === 'owner') return null;

  async function handleDelete() {
    if (confirm("Are you sure you want to delete this user? This cannot be undone.")) {
      setIsPending(true)
      const formData = new FormData()
      formData.append('userId', userId)
      formData.append('role', role)
      
      const result = await deleteUser(formData)
      if (result?.error) {
        alert(result.error)
      }
      setIsPending(false)
    }
  }

  return (
    <button onClick={handleDelete} disabled={isPending} style={{ padding: "0.25rem 0.5rem", backgroundColor: "var(--danger-bg)", color: "var(--danger)", borderRadius: "var(--radius-sm)", fontSize: "0.75rem" }}>
      {isPending ? 'Removing...' : 'Remove'}
    </button>
  )
}
