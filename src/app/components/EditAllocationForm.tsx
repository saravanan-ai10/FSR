'use client'

import { useState } from 'react'
import { Users, Edit2, X, Check } from 'lucide-react'
import Link from 'next/link'
import { updateJobAllocations } from '@/app/actions/job'

export default function EditAllocationForm({ 
  jobId, 
  currentAllocations, 
  allEngineers 
}: { 
  jobId: string, 
  currentAllocations: any[], 
  allEngineers: any[] 
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Keep track of selected engineers internally while editing
  const [selectedIds, setSelectedIds] = useState<string[]>(
    currentAllocations.map((a: any) => a.engineer.id)
  )

  const toggleEngineer = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter(eId => eId !== id))
    } else {
      setSelectedIds([...selectedIds, id])
    }
  }

  const handleSave = async () => {
    if (selectedIds.length === 0) {
      setError("Please select at least one engineer")
      return
    }

    setIsPending(true)
    setError(null)

    const formData = new FormData()
    formData.append('jobId', jobId)
    selectedIds.forEach(id => formData.append('engineerIds', id))

    const result = await updateJobAllocations(formData)

    if (result?.error) {
      setError(result.error)
      setIsPending(false)
    } else {
      setIsEditing(false)
      setIsPending(false)
    }
  }

  const cancelEdit = () => {
    // Revert selection
    setSelectedIds(currentAllocations.map((a: any) => a.engineer.id))
    setIsEditing(false)
    setError(null)
  }

  if (!isEditing) {
    return (
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
          <span style={{ color: "var(--text-muted)", fontSize: "0.875rem", display: "block" }}>Allocated Engineers</span>
          <button 
            onClick={() => setIsEditing(true)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', fontWeight: 'bold' }}
          >
            <Edit2 size={12} /> Edit
          </button>
        </div>
        
        {currentAllocations?.map((a: any) => (
          <Link href={`/admin/engineers/${a.engineer?.id}`} key={a.engineer?.id} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: "500", textDecoration: "none", color: "var(--text-main)", marginBottom: "0.5rem" }}>
            <Users size={16} color="var(--primary)" />
            {a.engineer?.full_name}
          </Link>
        ))}
      </div>
    )
  }

  return (
    <div style={{ backgroundColor: 'var(--bg-main)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <span style={{ fontWeight: "bold", fontSize: "0.875rem" }}>Edit Allocations</span>
        <button onClick={cancelEdit} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
          <X size={16} />
        </button>
      </div>

      {error && <div style={{ color: 'var(--danger)', fontSize: '0.75rem', marginBottom: '1rem' }}>{error}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: '200px', overflowY: 'auto', marginBottom: '1rem' }}>
        {allEngineers.map(eng => {
          const isSelected = selectedIds.includes(eng.id)
          return (
            <label 
              key={eng.id} 
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.5rem',
                cursor: 'pointer',
                padding: '0.5rem',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: isSelected ? 'var(--primary-glow)' : 'transparent',
                border: isSelected ? '1px solid var(--primary)' : '1px solid transparent',
                transition: 'all 0.2s'
              }}
            >
              <input 
                type="checkbox" 
                checked={isSelected}
                onChange={() => toggleEngineer(eng.id)}
                style={{ width: '16px', height: '16px' }}
                disabled={isPending}
              />
              <span style={{ fontSize: '0.875rem', fontWeight: isSelected ? 'bold' : 'normal' }}>
                {eng.full_name}
              </span>
            </label>
          )
        })}
      </div>

      <button 
        onClick={handleSave} 
        disabled={isPending}
        className="btn btn-primary" 
        style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '0.5rem', alignItems: 'center' }}
      >
        {isPending ? 'Saving...' : <><Check size={16} /> Save Allocations</>}
      </button>
    </div>
  )
}
