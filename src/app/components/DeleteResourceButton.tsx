'use client'

import { useState } from 'react'
import { deleteClient, deleteContractor } from '@/app/actions/resource'

export default function DeleteResourceButton({ id, type }: { id: string, type: 'client' | 'contractor' }) {
  const [isPending, setIsPending] = useState(false)

  async function handleDelete() {
    if (confirm(`Are you sure you want to delete this ${type}?`)) {
      setIsPending(true)
      const formData = new FormData()
      formData.append('id', id)
      
      const result = type === 'client' 
        ? await deleteClient(formData)
        : await deleteContractor(formData)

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
