'use client'

import { useState, useRef, useEffect } from 'react'
import { updateJobLog, saveCustomerSignoff } from '@/app/actions/execution'
import { Plus, Trash2, PenTool, Star, CheckCircle2, Clock, Home, Play, Square, LogOut, X, AlertTriangle } from 'lucide-react'
import DateTimePicker from './DateTimePicker'

export default function JobExecutionForm({ job, logs, userRole }: { job: any, logs: any[], userRole?: string }) {
  const [currentLog, setCurrentLog] = useState<any>(logs?.[0] || null)
  const [isEditing, setIsEditing] = useState<boolean>(!logs?.[0]?.id)
  const [activeTab, setActiveTab] = useState<'time' | 'report'>('time')
  const [formKey, setFormKey] = useState<number>(0)
  const [prevLogs, setPrevLogs] = useState<any[]>(logs)
  
  const canEditArrivalDepart = userRole === 'admin' || userRole === 'owner'
  
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [justSavedLogId, setJustSavedLogId] = useState<string | null>(null)
  const [confirmingField, setConfirmingField] = useState<string | null>(null)
  
  const [parts, setParts] = useState<{ part_name?: string, installed_serial: string, removed_serial: string }[]>(
    currentLog?.parts_used || []
  )
  

  // Signature state
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isFollowUp, setIsFollowUp] = useState<boolean>(job.status !== 'finished' && job.status !== 'completed')
  const [hasNewSignature, setHasNewSignature] = useState(false)
  const [rating, setRating] = useState<number>(currentLog?.customer_rating || 5)
  const [remarks, setRemarks] = useState(currentLog?.customer_remarks || '')
  
  const feCanvasRef = useRef<HTMLCanvasElement>(null)
  const [hasNewFeSignature, setHasNewFeSignature] = useState(false)
  const isFeDrawing = useRef(false)
  const lastFePos = useRef({ x: 0, y: 0 })
  
  const isDrawing = useRef(false)
  const lastPos = useRef({ x: 0, y: 0 })
  
  const CANVAS_W = 1200
  const CANVAS_H = 400

  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.fillStyle = "white"
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
      }
    }
    const feCanvas = feCanvasRef.current
    if (feCanvas) {
      const feCtx = feCanvas.getContext('2d')
      if (feCtx) {
        feCtx.fillStyle = "white"
        feCtx.fillRect(0, 0, CANVAS_W, CANVAS_H)
      }
    }
  }, [job.status, isFollowUp])

  // Synchronously adjust currentLog state when logs prop changes (e.g. after database updates / page revalidations)
  if (logs !== prevLogs) {
    setPrevLogs(logs)
    if (!logs || logs.length === 0) {
      setCurrentLog(null)
      setParts([])
    } else if (justSavedLogId) {
      const updatedLog = logs.find((l: any) => l.id === justSavedLogId)
      if (updatedLog) {
        setCurrentLog(updatedLog)
        // Never wipe out parts if user is actively drafting them in edit mode
        if (!isEditing) {
          setParts(updatedLog.parts_used || [])
        }
        setJustSavedLogId(null)
      }
    } else if (!currentLog?.id) {
      // If we are editing an unsaved draft, only bind to logs[0] if the draft has
      // captured presence timestamps (which means a database log was created by status buttons)
      const hasPresenceCaptured = currentLog?.onsite_arrival || currentLog?.onsite_depart
      if (hasPresenceCaptured && logs[0]) {
        setCurrentLog(logs[0])
        setParts(logs[0].parts_used || [])
      }
    } else {
      // Sync the active log with updated database records
      const updated = logs.find((l: any) => l.id === currentLog.id)
      if (updated) {
        setCurrentLog(updated)
        // Keep parts in sync unless the user is actively editing them
        if (!isEditing) {
          setParts(updated.parts_used || [])
        }
      }
    }
    
    // Sync signature states when log changes
    setRating(currentLog?.customer_rating || 5)
    setRemarks(currentLog?.customer_remarks || '')
    setHasNewSignature(false)
    setHasNewFeSignature(false)
  }




  const handleCancel = () => {
    setIsEditing(false)
    setParts(currentLog?.parts_used || [])
    setFormKey(prev => prev + 1)
    setError(null)
    setSuccess(null)
  }

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget
    if (!canvas) return { x: 0, y: 0 }
    
    const rect = canvas.getBoundingClientRect()
    const scaleX = CANVAS_W / Math.max(1, rect.width)
    const scaleY = CANVAS_H / Math.max(1, rect.height)
    
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    }
  }

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    
    canvas.setPointerCapture(e.pointerId)
    isDrawing.current = true
    setHasNewSignature(true)
    
    const pos = getPos(e)
    lastPos.current = pos
    
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 18
      ctx.fillStyle = '#000000'
      ctx.beginPath()
      ctx.arc(pos.x, pos.y, ctx.lineWidth / 2, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    if (!isDrawing.current) return
    
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    
    const pos = getPos(e)
    
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 18
    ctx.strokeStyle = '#000000'
    ctx.beginPath()
    ctx.moveTo(lastPos.current.x, lastPos.current.y)
    ctx.lineTo(pos.x, pos.y)
    ctx.stroke()
    
    lastPos.current = pos
  }

  const stopDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    if (!isDrawing.current) return
    
    isDrawing.current = false
    const canvas = canvasRef.current
    if (canvas) {
      canvas.releasePointerCapture(e.pointerId)
    }
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.fillStyle = "white"
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    setHasNewSignature(false)
  }

  const startFeDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const canvas = feCanvasRef.current
    if (!canvas) return
    canvas.setPointerCapture(e.pointerId)
    isFeDrawing.current = true
    setHasNewFeSignature(true)
    const pos = getPos(e)
    lastFePos.current = pos
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 18
      ctx.fillStyle = '#000000'
      ctx.beginPath()
      ctx.arc(pos.x, pos.y, ctx.lineWidth / 2, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  const drawFe = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    if (!isFeDrawing.current) return
    const canvas = feCanvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const pos = getPos(e)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 18
    ctx.strokeStyle = '#000000'
    ctx.beginPath()
    ctx.moveTo(lastFePos.current.x, lastFePos.current.y)
    ctx.lineTo(pos.x, pos.y)
    ctx.stroke()
    lastFePos.current = pos
  }

  const stopFeDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    if (!isFeDrawing.current) return
    isFeDrawing.current = false
    const canvas = feCanvasRef.current
    if (canvas) canvas.releasePointerCapture(e.pointerId)
  }

  const clearFeCanvas = () => {
    const canvas = feCanvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.fillStyle = "white"
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    setHasNewFeSignature(false)
  }

  const addPart = () => {
    setParts([...parts, { part_name: '', installed_serial: '', removed_serial: '' }])
  }

  const removePart = (index: number) => {
    const newParts = [...parts]
    newParts.splice(index, 1)
    setParts(newParts)
  }

  const updatePart = (index: number, field: 'part_name' | 'installed_serial' | 'removed_serial', value: string) => {
    const newParts = [...parts]
    newParts[index][field] = value
    setParts(newParts)
  }

  // Determine current progression
  const isFinished = job.status === 'completed' || job.status === 'finished'
  const isOngoing = job.status === 'ongoing' || isFinished

  // Convert UTC timestamp strings to local datetime-local format and round to nearest 15 mins
  const toLocalISO = (dateStr: string) => {
    if (!dateStr) return ''
    
    // Check if it's already a local ISO string (has T, no timezone offset/Z indicator)
    const hasTimezone = dateStr.endsWith('Z') || dateStr.includes('+') || (dateStr.lastIndexOf('-') > 10)
    if (dateStr.includes('T') && !hasTimezone) {
      return dateStr.slice(0, 16)
    }

    try {
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return ''
      
      const mins = d.getMinutes()
      const roundedMins = Math.round(mins / 15) * 15
      d.setMinutes(roundedMins)
      d.setSeconds(0)
      d.setMilliseconds(0)

      return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
    } catch {
      return ''
    }
  }

  // Convert local datetime string to absolute UTC ISO string
  const toUTCISO = (dateStr: string) => {
    if (!dateStr) return ''
    try {
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return ''
      return d.toISOString()
    } catch {
      return ''
    }
  }

  // Capture the current time rounded to the nearest 15 minutes
  const captureRoundedNow = () => {
    const now = new Date()
    const mins = now.getMinutes()
    const rounded = Math.round(mins / 15) * 15
    now.setMinutes(rounded)
    now.setSeconds(0)
    now.setMilliseconds(0)
    // Return as local ISO string (no timezone shift)
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const hour = String(now.getHours()).padStart(2, '0')
    const minute = String(now.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day}T${hour}:${minute}`
  }

  // Capture a time field with confirmation and save immediately
  const handleConfirmCapture = async (field: string, label: string) => {
    const time = captureRoundedNow()
    
    // Optimistically update local state
    setCurrentLog((prev: any) => ({
      ...(prev || {}),
      [field]: time
    }))

    // Construct FormData to save immediately
    const formData = new FormData()
    formData.append('jobId', job.id)
    if (currentLog?.id) formData.append('logId', currentLog.id)
    
    // Append all times including the newly captured one
    timeSteps.forEach(t => {
      const v = t.key === field ? time : currentLog?.[t.key]
      if (v) formData.append(t.formName, toUTCISO(v))
    })
    
    // Intentionally omit partsUsed, summary, and status here!
    // This ensures clicking "Capture Now" ONLY saves the times,
    // without wiping out your unsaved draft parts/summary,
    // and without prematurely marking the job as finished.
    
    setIsPending(true)
    setError(null)
    setSuccess(null)
    
    const result = await updateJobLog(formData)
    setIsPending(false)
    setConfirmingField(null)
    
    if (result?.error) {
      setError(result.error)
    } else if (result?.success) {
      setSuccess(`Time for ${label} captured and saved successfully!`)
      if (result.logId) setJustSavedLogId(result.logId)
      // We explicitly DO NOT call setIsEditing(false) here,
      // so if you were editing parts/summary on the other tab, you stay in edit mode!
    }
  }

  // Time tracking steps configuration
  const timeSteps = [
    { key: 'start_from_home', formName: 'startHome', label: 'Start from Home', icon: Home, color: '#6366f1', selfCapture: true },
    { key: 'onsite_arrival', formName: 'onsiteArrival', label: 'Onsite Arrival', icon: Clock, color: '#10b981', selfCapture: true },
    { key: 'activity_start', formName: 'activityStart', label: 'Activity Start', icon: Play, color: '#f59e0b', selfCapture: true },
    { key: 'activity_end', formName: 'activityEnd', label: 'Activity End', icon: Square, color: '#ef4444', selfCapture: true },
    { key: 'onsite_depart', formName: 'onsiteDepart', label: 'Site Departure', icon: LogOut, color: '#ec4899', selfCapture: true },
    { key: 'end_reached_home', formName: 'endHome', label: 'Reached Home', icon: Home, color: '#8b5cf6', selfCapture: true },
  ]

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    
    const currentStatus = formData.get('status') as string;

    if (currentStatus === 'finished' && !hasNewSignature && !currentLog?.customer_signature) {
      setError("A customer signature is required to close the ticket.")
      setIsPending(false)
      return
    }
    
    if (currentStatus === 'finished' && !hasNewFeSignature && !currentLog?.engineer_signature) {
      setError("An engineer signature is required to close the ticket.")
      setIsPending(false)
      return
    }

    // Process form data
    const result = await updateJobLog(formData)
    
    // Process signature if we have a new signature or updated rating/remarks
    let sigResult = null;
    const feSignatureDataUrl = hasNewFeSignature && feCanvasRef.current ? feCanvasRef.current.toDataURL('image/png') : null;
    const custSignatureDataUrl = hasNewSignature && canvasRef.current ? canvasRef.current.toDataURL('image/png') : null;
    
    const savedLogId = currentLog?.id || result?.logId;
    
    const hasRatingChanged = rating !== (currentLog?.customer_rating || 5);
    const hasRemarksChanged = remarks !== (currentLog?.customer_remarks || '');

    if (savedLogId && (hasNewSignature || hasNewFeSignature || hasRatingChanged || hasRemarksChanged || currentStatus === 'finished')) {
      sigResult = await saveCustomerSignoff(job.id, savedLogId, custSignatureDataUrl, rating, remarks, feSignatureDataUrl)
    }
    
    if (result?.error) {
      setError(result.error)
    } else if (sigResult?.error) {
      setError(sigResult.error)
    } else if (result?.success) {
      setSuccess("Job updated and saved successfully!")
      if (result.logId) setJustSavedLogId(result.logId)
      setIsEditing(false)
    }
    
    setIsPending(false)
  }

  const renderTimeStep = (step: any, idx: number, arr: any[], offset: number = 0) => {
    const globalIdx = offset + idx
    const value = currentLog?.[step.key] || ''
    
    // Strict sequence: ALL previous steps in the entire timeSteps array must be filled
    const isAllPreviousFilled = timeSteps.slice(0, globalIdx).every(s => !!currentLog?.[s.key])
    const canCapture = isAllPreviousFilled && !value && step.selfCapture
    const StepIcon = step.icon

    return (
      <div key={step.key} style={{
        borderBottom: idx < arr.length - 1 ? '1px solid var(--border-color)' : 'none',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0.75rem 1rem',
          backgroundColor: value ? `${step.color}08` : 'transparent',
          gap: '0.75rem',
        }}>
          {/* Left: Step number + icon + label */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: '1 1 auto' }}>
            <div style={{
              width: '26px', height: '26px', borderRadius: '50%', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              backgroundColor: value ? step.color : 'var(--border-color)',
              color: value ? '#fff' : 'var(--text-muted)',
              fontSize: '0.7rem', fontWeight: 'bold',
            }}>
              {value ? <CheckCircle2 size={14} /> : globalIdx + 1}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: '600', color: 'var(--text-main)' }}>{step.label}</span>
              {!step.selfCapture && !value && (
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>{step.hint}</span>
              )}
            </div>
          </div>

          {/* Right: Value or Capture button or Admin editor */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            {canEditArrivalDepart && isEditing ? (
              <>
                <input type="hidden" name={step.formName} value={toUTCISO(value)} />
                <DateTimePicker name={`${step.formName}_edit`} defaultValue={toLocalISO(value)} disabled={isPending} onChange={(v: string) => {
                  setCurrentLog((prev: any) => ({ ...(prev || {}), [step.key]: v }))
                }} />
              </>
            ) : (
              <>
                <input type="hidden" name={step.formName} value={toUTCISO(value)} />
                {value ? (
                  <span style={{ fontWeight: 'bold', fontSize: '0.88rem', color: step.color, whiteSpace: 'nowrap' }}>
                    {new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                ) : step.selfCapture ? (
                  <button
                    type="button"
                    disabled={isPending || !canCapture || confirmingField !== null}
                    onClick={() => setConfirmingField(step.key)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid ' + (canCapture ? step.color : 'var(--border-color)'),
                      backgroundColor: canCapture ? step.color : 'transparent',
                      color: canCapture ? '#fff' : 'var(--text-muted)',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      cursor: canCapture ? 'pointer' : 'not-allowed',
                      display: 'flex', alignItems: 'center', gap: '0.35rem',
                      opacity: canCapture ? 1 : 0.5,
                      transition: 'all 0.2s ease',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <StepIcon size={13} /> Capture Now
                  </button>
                ) : (
                  <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>—</span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Inline confirmation block */}
        {confirmingField === step.key && (
          <div style={{
            padding: '1rem',
            backgroundColor: `${step.color}0d`,
            borderTop: '1px solid var(--border-color)',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', color: step.color, fontWeight: 'bold', fontSize: '0.85rem' }}>
              <AlertTriangle size={15} />
              Confirm Time Capture
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '0 0 1rem 0', lineHeight: '1.4' }}>
              Are you sure you want to capture the current time for <strong>{step.label}</strong>? This will be rounded to the nearest 15 minutes and saved immediately.
            </p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                onClick={() => setConfirmingField(null)}
                className="btn btn-outline"
                disabled={isPending}
                style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', fontSize: '0.8rem', padding: '0.4rem' }}
              >
                <X size={13} /> Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmCapture(step.key, step.label)}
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
                  backgroundColor: step.color,
                  color: '#fff',
                  border: 'none',
                  fontWeight: 'bold'
                }}
              >
                {isPending ? 'Saving...' : <><CheckCircle2 size={13} /> Yes, Capture Time</>}
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="glass-panel" style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "1.5rem", borderBottom: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 style={{ margin: 0, fontSize: "1.25rem" }}>Service Execution Log</h2>
        {logs && logs.length > 0 && (
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
            <select 
              value={currentLog?.id || 'new'} 
              onChange={(e) => {
                if (e.target.value === 'new') {
                  setCurrentLog(null)
                  setParts([])
                  setIsEditing(true)
                } else {
                  const selected = logs.find(l => l.id === e.target.value)
                  setCurrentLog(selected)
                  setParts(selected?.parts_used || [])
                  setIsEditing(false)
                }
                setSuccess(null)
                setError(null)
              }}
              style={{ padding: "0.25rem 0.5rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)" }}
            >
              {logs.map((l, i) => (
                <option key={l.id} value={l.id}>Visit {logs.length - i} ({new Date(l.updated_at).toLocaleDateString()})</option>
              ))}
              {!currentLog?.id && job.status !== 'finished' && job.status !== 'completed' && <option value="new">New Visit (Draft)</option>}
            </select>
            
            {currentLog?.id && job.status !== 'finished' && job.status !== 'completed' && (
              <button 
                type="button" 
                onClick={() => {
                  setCurrentLog(null)
                  setParts([])
                  setIsEditing(true)
                }}
                className="btn btn-primary btn-sm"
                style={{ padding: "0.25rem 0.75rem", fontSize: "0.875rem" }}
              >
                + Start New Visit
              </button>
            )}
          </div>
        )}
      </div>

      <form key={`${currentLog?.id || 'new'}-${formKey}`} action={handleSubmit} style={{ padding: "2rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        
        {error && <div style={{ color: "var(--danger)", padding: "1rem", backgroundColor: "var(--danger-bg)", borderRadius: "var(--radius-md)" }}>{error}</div>}
        {success && <div style={{ color: "var(--success)", padding: "1rem", backgroundColor: "rgba(16, 185, 129, 0.1)", borderRadius: "var(--radius-md)" }}>{success}</div>}

        {/* Tab Navigation */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', marginBottom: '0.5rem', marginTop: '-0.5rem' }}>
          <button
            type="button"
            onClick={() => setActiveTab('time')}
            style={{
              padding: '0.75rem 1.5rem',
              fontWeight: 'bold',
              borderBottom: activeTab === 'time' ? '2px solid var(--primary)' : '2px solid transparent',
              color: activeTab === 'time' ? 'var(--primary)' : 'var(--text-muted)',
              backgroundColor: 'transparent',
              borderTop: 'none', borderLeft: 'none', borderRight: 'none',
              cursor: 'pointer',
              outline: 'none',
              transition: 'all 0.2s ease'
            }}
          >
            Time Tracking
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('report')}
            style={{
              padding: '0.75rem 1.5rem',
              fontWeight: 'bold',
              borderBottom: activeTab === 'report' ? '2px solid var(--primary)' : '2px solid transparent',
              color: activeTab === 'report' ? 'var(--primary)' : 'var(--text-muted)',
              backgroundColor: 'transparent',
              borderTop: 'none', borderLeft: 'none', borderRight: 'none',
              cursor: 'pointer',
              outline: 'none',
              transition: 'all 0.2s ease'
            }}
          >
            Activity Report
          </button>
        </div>

        <input type="hidden" name="jobId" value={job.id} />
        {currentLog?.id && <input type="hidden" name="logId" value={currentLog.id} />}
        <input type="hidden" name="partsUsed" value={JSON.stringify(parts)} />
        <input type="hidden" name="status" value={isFollowUp ? 'ongoing' : 'finished'} />

        {activeTab === 'time' && (
          <div style={{
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            overflow: 'hidden',
            backgroundColor: 'var(--bg-main)',
          }}>
            <div style={{ padding: '0.75rem 1rem', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Clock size={16} color="var(--primary)" />
              <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Sequential Time Tracking</span>
            </div>

            {timeSteps.map((step, idx, arr) => renderTimeStep(step, idx, arr, 0))}
          </div>
        )}

        {activeTab === 'report' && (
          <div className="responsive-form-grid" style={{ gap: "1.5rem" }}>

        {/* Parts */}
        <div style={{ gridColumn: "1 / -1" }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            <h3 style={{ margin: 0 }}>Parts Replaced / Installed</h3>
            <button type="button" onClick={addPart} disabled={isPending || !isEditing} className="btn btn-outline btn-sm" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Plus size={14} /> Add Part
            </button>
          </div>
          
          {parts.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontStyle: 'italic', marginBottom: '1rem' }}>No parts recorded for this job. Click &quot;Add Part&quot; to record an installation or replacement.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '1rem' }}>
              {parts.map((part, index) => (
                <div key={index} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end', backgroundColor: 'var(--bg-main)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div>
                    <label style={{ fontSize: '0.8rem' }}>Part Name / Description <span style={{ color: 'var(--danger)' }}>*</span></label>
                    <input 
                      type="text" 
                      value={part.part_name || ''} 
                      onChange={(e) => updatePart(index, 'part_name', e.target.value)} 
                      disabled={isPending || !isEditing} 
                      placeholder="e.g. Hard Drive" 
                      required
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem' }}>Installed Serial <span style={{ color: 'var(--danger)' }}>*</span></label>
                    <input 
                      type="text" 
                      value={part.installed_serial} 
                      onChange={(e) => updatePart(index, 'installed_serial', e.target.value.toUpperCase())} 
                      disabled={isPending || !isEditing} 
                      placeholder="e.g. NEW-9JCCBZ1" 
                      required
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.8rem' }}>Removed Serial (Optional)</label>
                    <input 
                      type="text" 
                      value={part.removed_serial} 
                      onChange={(e) => updatePart(index, 'removed_serial', e.target.value.toUpperCase())} 
                      disabled={isPending || !isEditing} 
                      placeholder="Leave blank if fresh install" 
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={() => removePart(index)} 
                    disabled={isPending || !isEditing}
                    style={{ 
                      color: 'var(--danger)', 
                      padding: '0.5rem', 
                      backgroundColor: 'transparent', 
                      border: 'none', 
                      cursor: (isPending || !isEditing) ? 'not-allowed' : 'pointer', 
                      display: 'flex', 
                      alignItems: 'center',
                      opacity: (isPending || !isEditing) ? 0.5 : 1
                    }}
                    title="Remove Part"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ gridColumn: "1 / -1" }}>
          <label>Activity Summary (Free text)</label>
          <textarea 
            name="summary" 
            defaultValue={currentLog?.summary} 
            disabled={isPending || !isEditing} 
            placeholder="Describe the activity performed..."
            style={{ minHeight: "150px" }}
          ></textarea>
        </div>
        
        {/* Job Conclusion section */}
        <div style={{ gridColumn: "1 / -1", backgroundColor: "var(--bg-main)", padding: "1.5rem", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)", marginTop: "1rem" }}>
          <h3 style={{ margin: "0 0 1rem 0", color: "var(--primary)" }}>Job Conclusion & Sign-off</h3>
          
          <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            
            <div style={{ padding: '1rem', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.75rem', color: 'var(--text-main)' }}>Ticket Status (After today&apos;s visit):</label>
              <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                <div 
                  onClick={() => { if (isEditing) setIsFollowUp(false); }} 
                  style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', cursor: isEditing ? 'pointer' : 'default', userSelect: 'none', opacity: isEditing ? 1 : 0.8 }}
                >
                  <div style={{
                    width: '18px',
                    height: '18px',
                    border: '2px solid var(--primary)',
                    borderRadius: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: !isFollowUp ? 'var(--primary)' : 'transparent',
                    transition: 'all 0.2s ease',
                    color: 'white',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }}>
                    {!isFollowUp && '✓'}
                  </div>
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-main)', fontWeight: !isFollowUp ? '600' : '400' }}>
                    Work Completed (Close Ticket)
                  </span>
                </div>

                <div 
                  onClick={() => { if (isEditing) setIsFollowUp(true); }} 
                  style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', cursor: isEditing ? 'pointer' : 'default', userSelect: 'none', opacity: isEditing ? 1 : 0.8 }}
                >
                  <div style={{
                    width: '18px',
                    height: '18px',
                    border: '2px solid var(--primary)',
                    borderRadius: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isFollowUp ? 'var(--primary)' : 'transparent',
                    transition: 'all 0.2s ease',
                    color: 'white',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }}>
                    {isFollowUp && '✓'}
                  </div>
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-main)', fontWeight: isFollowUp ? '600' : '400' }}>
                    Requires Follow-up (Keep Ticket Open)
                  </span>
                </div>
              </div>
            </div>

              {isFollowUp && (
                <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', padding: '1rem', backgroundColor: 'white', borderRadius: 'var(--radius-md)' }}>
                  Signature and rating are optional for Follow up / Pending jobs, but can be captured if requested by the client.
                </div>
              )}
                <>
                  <div>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Customer Signature</label>
                    {currentLog?.customer_signature && !hasNewSignature ? (
                      <div style={{ position: 'relative', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '1rem', backgroundColor: 'white', textAlign: 'center' }}>
                        <img src={currentLog.customer_signature} alt="Customer Signature" style={{ maxHeight: '120px' }} />
                        {isEditing && (
                          <button 
                            type="button"
                            onClick={() => setHasNewSignature(true)}
                            className="btn btn-outline btn-sm"
                            style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                          >
                            Resign
                          </button>
                        )}
                        <div style={{ color: 'var(--success)', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                          <CheckCircle2 size={16} /> Signed on {new Date(currentLog.customer_signed_at).toLocaleDateString()}
                        </div>
                      </div>
                    ) : (
                      <div style={{ 
                        border: '2px dashed var(--border-color)', 
                        borderRadius: 'var(--radius-md)',
                        overflow: 'hidden',
                        backgroundColor: 'white',
                        position: 'relative'
                      }}>
                        <canvas
                          ref={canvasRef}
                          width={1200}
                          height={400}
                          style={{ width: '100%', height: '200px', cursor: isEditing ? 'pointer' : 'not-allowed', touchAction: 'none' }}
                          onPointerDown={isEditing ? startDrawing : undefined}
                          onPointerMove={isEditing ? draw : undefined}
                          onPointerUp={isEditing ? stopDrawing : undefined}
                          onPointerCancel={isEditing ? stopDrawing : undefined}
                          onPointerLeave={isEditing ? stopDrawing : undefined}
                        />
                        {isEditing && (
                          <button 
                            type="button"
                            onClick={clearCanvas}
                            style={{ 
                              position: 'absolute', top: '10px', right: '10px', 
                              background: 'white', border: '1px solid #ccc', borderRadius: '4px',
                              padding: '4px 8px', fontSize: '12px', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', gap: '4px'
                            }}
                          >
                            <PenTool size={14} /> Clear
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Engineer Signature</label>
                    {currentLog?.engineer_signature && !hasNewFeSignature ? (
                      <div style={{ position: 'relative', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '1rem', backgroundColor: 'white', textAlign: 'center' }}>
                        <img src={currentLog.engineer_signature} alt="Engineer Signature" style={{ maxHeight: '120px' }} />
                        {isEditing && (
                          <button 
                            type="button"
                            onClick={() => setHasNewFeSignature(true)}
                            className="btn btn-outline btn-sm"
                            style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                          >
                            Resign
                          </button>
                        )}
                      </div>
                    ) : (
                      <div style={{ 
                        border: '2px dashed var(--border-color)', 
                        borderRadius: 'var(--radius-md)',
                        overflow: 'hidden',
                        backgroundColor: 'white',
                        position: 'relative'
                      }}>
                        <canvas
                          ref={feCanvasRef}
                          width={1200}
                          height={400}
                          style={{ width: '100%', height: '200px', cursor: isEditing ? 'pointer' : 'not-allowed', touchAction: 'none' }}
                          onPointerDown={isEditing ? startFeDrawing : undefined}
                          onPointerMove={isEditing ? drawFe : undefined}
                          onPointerUp={isEditing ? stopFeDrawing : undefined}
                          onPointerCancel={isEditing ? stopFeDrawing : undefined}
                          onPointerLeave={isEditing ? stopFeDrawing : undefined}
                        />
                        {isEditing && (
                          <button 
                            type="button"
                            onClick={clearFeCanvas}
                            style={{ 
                              position: 'absolute', top: '10px', right: '10px', 
                              background: 'white', border: '1px solid #ccc', borderRadius: '4px',
                              padding: '4px 8px', fontSize: '12px', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', gap: '4px'
                            }}
                          >
                            <PenTool size={14} /> Clear
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Service Rating</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => { if (isEditing) setRating(star); }}
                          style={{ 
                            background: 'none', border: 'none', cursor: isEditing ? 'pointer' : 'default', padding: '0.25rem',
                            color: star <= rating ? '#f59e0b' : '#d1d5db'
                          }}
                        >
                          <Star size={32} fill={star <= rating ? '#f59e0b' : 'none'} />
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div>
                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Remarks (Optional)</label>
                <textarea
                  value={remarks}
                  onChange={(e) => { if (isEditing) setRemarks(e.target.value); }}
                  disabled={isPending || !isEditing}
                  placeholder="Any feedback on the service provided?"
                  style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', minHeight: '80px' }}
                />
              </div>
          </div>
        </div>
      </div>
      )}

      {activeTab === 'report' && (
        <>
          {!isEditing ? (
            <button 
              type="button" 
              onClick={() => { setIsEditing(true); setError(null); setSuccess(null); }} 
              className="btn btn-primary" 
              disabled={isPending}
              style={{ width: '100%', marginTop: '1rem' }}
            >
              Edit Details
            </button>
          ) : (
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button type="submit" disabled={isPending} className="btn btn-primary" style={{ flex: 1 }}>
                {isPending ? 'Saving...' : 'Save Details'}
              </button>
              <button type="button" onClick={handleCancel} disabled={isPending} className="btn btn-outline" style={{ flex: 1 }}>
                Cancel
              </button>
            </div>
          )}
        </>
      )}
    </form>
    </div>
  )
}
