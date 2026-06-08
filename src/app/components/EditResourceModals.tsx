'use client'

import { useState, useRef, useEffect } from 'react'
import { Edit2, X } from 'lucide-react'
import { updateUser, updateClientRecord, updateContractor } from '@/app/actions/resource'

export function EditUserModal({ user, isOwner }: { user: any, isOwner: boolean }) {
  const [isOpen, setIsOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  const canEdit = isOwner || (user.role !== 'admin' && user.role !== 'owner')
  if (!canEdit) return null

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    formData.append('userId', user.id)
    
    const result = await updateUser(formData)
    if (result?.error) setError(result.error)
    else if (result?.success) {
      setSuccess(result.success)
      timeoutRef.current = setTimeout(() => setIsOpen(false), 1500)
    }
    setIsPending(false)
  }

  return (
    <>
      <button onClick={() => setIsOpen(true)} className="btn btn-outline" style={{ padding: '0.25rem' }} title="Edit User">
        <Edit2 size={14} />
      </button>

      {isOpen && (
        <div onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-panel" style={{ padding: "2rem", width: "100%", maxWidth: "400px", position: 'relative', backgroundColor: 'var(--bg-main)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0 }}>Edit User</h3>
              <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>
            
            <form action={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {error && <div style={{ color: "var(--danger)" }}>{error}</div>}
              {success && <div style={{ color: "var(--success)" }}>{success}</div>}

              <div>
                <label>Full Name</label>
                <input type="text" name="fullName" required disabled={isPending} defaultValue={user.full_name} style={{ width: '100%' }} />
              </div>

              <div>
                <label>Nickname (Short Name for Grid)</label>
                <input type="text" name="nickname" required disabled={isPending} defaultValue={user.nickname || ''} style={{ width: '100%' }} />
              </div>

              <div>
                <label>Mobile Number</label>
                <input type="text" name="email" required disabled={isPending} defaultValue={user.email || ''} style={{ width: '100%' }} />
              </div>

              <div>
                <label>Password</label>
                <input type="text" name="password" placeholder="Leave blank to keep unchanged" disabled={isPending} style={{ width: '100%' }} />
              </div>

              <div>
                <label>Role</label>
                <select name="role" required disabled={isPending || user.role === 'owner'} defaultValue={user.role} style={{ width: '100%' }}>
                  <option value="intern">Intern</option>
                  <option value="fe">Field Engineer (FE)</option>
                  {isOwner && <option value="admin">Admin</option>}
                  {user.role === 'owner' && <option value="owner">Owner</option>}
                </select>
                {user.role === 'owner' && (
                  <input type="hidden" name="role" value="owner" />
                )}
              </div>

              <button type="submit" className="btn btn-primary" disabled={isPending}>
                {isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export function EditClientModal({ client }: { client: any }) {
  const [isOpen, setIsOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    formData.append('id', client.id)
    
    const result = await updateClientRecord(formData)
    if (result?.error) setError(result.error)
    else if (result?.success) {
      setSuccess(result.success)
      timeoutRef.current = setTimeout(() => setIsOpen(false), 1500)
    }
    setIsPending(false)
  }

  return (
    <>
      <button onClick={() => setIsOpen(true)} className="btn btn-outline" style={{ padding: '0.25rem' }} title="Edit Client">
        <Edit2 size={14} />
      </button>

      {isOpen && (
        <div onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-panel" style={{ padding: "2rem", width: "100%", maxWidth: "400px", position: 'relative', backgroundColor: 'var(--bg-main)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0 }}>Edit Client</h3>
              <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>
            
            <form action={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {error && <div style={{ color: "var(--danger)" }}>{error}</div>}
              {success && <div style={{ color: "var(--success)" }}>{success}</div>}

              <div>
                <label>Client Name</label>
                <input type="text" name="name" required disabled={isPending} defaultValue={client.name} style={{ width: '100%' }} />
              </div>
              <div>
                <label>Contact Email (Optional)</label>
                <input type="email" name="email" disabled={isPending} defaultValue={client.contact_email || ''} style={{ width: '100%' }} />
              </div>
              <div>
                <label>Contact Phone (Optional)</label>
                <input type="text" name="phone" disabled={isPending} defaultValue={client.contact_phone || ''} style={{ width: '100%' }} />
              </div>
              <div>
                <label>Address (Optional)</label>
                <textarea name="address" rows={2} disabled={isPending} defaultValue={client.address || ''} style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-main)', color: 'var(--text-main)', resize: 'vertical' }} />
              </div>
              <div>
                <label>Google Map Link (Optional)</label>
                <input type="url" name="googleMapLocation" disabled={isPending} defaultValue={client.google_map_location || ''} style={{ width: '100%' }} />
              </div>

              <button type="submit" className="btn btn-primary" disabled={isPending}>
                {isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export function EditContractorModal({ contractor }: { contractor: any }) {
  const [isOpen, setIsOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [])

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    formData.append('id', contractor.id)
    
    const result = await updateContractor(formData)
    if (result?.error) setError(result.error)
    else if (result?.success) {
      setSuccess(result.success)
      timeoutRef.current = setTimeout(() => setIsOpen(false), 1500)
    }
    setIsPending(false)
  }

  return (
    <>
      <button onClick={() => setIsOpen(true)} className="btn btn-outline" style={{ padding: '0.25rem' }} title="Edit Contractor">
        <Edit2 size={14} />
      </button>

      {isOpen && (
        <div onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="glass-panel" style={{ padding: "2rem", width: "100%", maxWidth: "400px", position: 'relative', backgroundColor: 'var(--bg-main)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0 }}>Edit Contractor</h3>
              <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>
            
            <form action={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {error && <div style={{ color: "var(--danger)" }}>{error}</div>}
              {success && <div style={{ color: "var(--success)" }}>{success}</div>}

              <div>
                <label>Contractor Name</label>
                <input type="text" name="name" required disabled={isPending} defaultValue={contractor.name} style={{ width: '100%' }} />
              </div>
              <div>
                <label>Contact Email (Optional)</label>
                <input type="email" name="email" disabled={isPending} defaultValue={contractor.contact_email || ''} style={{ width: '100%' }} />
              </div>
              <div>
                <label>Contact Phone (Optional)</label>
                <input type="text" name="phone" disabled={isPending} defaultValue={contractor.contact_phone || ''} style={{ width: '100%' }} />
              </div>

              <button type="submit" className="btn btn-primary" disabled={isPending}>
                {isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
