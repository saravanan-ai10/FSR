'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { deleteJob } from '@/app/actions/job'

export default function DeleteJobButton({ jobId }: { jobId: string }) {
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    if (window.confirm("Are you sure you want to delete this job? This action cannot be undone and will delete all associated execution logs.")) {
      setIsDeleting(true)
      const result = await deleteJob(jobId)
      
      if (result?.error) {
        alert(result.error)
        setIsDeleting(false)
      }
      // If successful, the server action revalidates the path which will update the UI
    }
  }

  return (
    <button 
      onClick={handleDelete}
      disabled={isDeleting}
      title="Delete Job"
      style={{
        background: 'none',
        border: 'none',
        color: isDeleting ? 'var(--text-muted)' : 'var(--danger)',
        cursor: isDeleting ? 'not-allowed' : 'pointer',
        padding: '0.25rem',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: isDeleting ? 0.5 : 1
      }}
    >
      <Trash2 size={16} />
    </button>
  )
}
