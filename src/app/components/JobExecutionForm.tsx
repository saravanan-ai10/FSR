'use client'

import { useState, useRef, useEffect } from 'react'
import { updateJobLog, saveCustomerSignoff } from '@/app/actions/execution'
import { Plus, Trash2, PenTool, Star, CheckCircle2 } from 'lucide-react'
import DateTimePicker from './DateTimePicker'

export default function JobExecutionForm({ job, logs }: { job: any, logs: any[] }) {
  const [currentLog, setCurrentLog] = useState<any>(logs?.[0] || null)
  
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)
  const [justSavedLogId, setJustSavedLogId] = useState<string | null>(null)
  
  const [parts, setParts] = useState<{ part_name?: string, installed_serial: string, removed_serial: string }[]>(
    currentLog?.parts_used || []
  )
  

  // Signature state
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isFollowUp, setIsFollowUp] = useState<boolean>(!job.customer_signature)
  const [hasNewSignature, setHasNewSignature] = useState(false)
  const [rating, setRating] = useState<number>(job.customer_rating || 5)
  const [remarks, setRemarks] = useState(job.customer_remarks || '')
  
  const isDrawing = useRef(false)
  const lastPos = useRef({ x: 0, y: 0 })
  
  const CANVAS_W = 1200
  const CANVAS_H = 400

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = "white"
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  }, [job.status, isFollowUp])

  useEffect(() => {
    if (justSavedLogId && logs) {
       const updatedLog = logs.find((l: any) => l.id === justSavedLogId)
       if (updatedLog) {
          setCurrentLog(updatedLog)
          setParts(updatedLog.parts_used || [])
       }
       setJustSavedLogId(null)
    }
  }, [logs, justSavedLogId])

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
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

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    
    const currentStatus = formData.get('status') as string;
    if (currentStatus === 'finished' && !hasNewSignature && !job.customer_signature) {
      setError("A customer signature is required to close the ticket.")
      setIsPending(false)
      return
    }

    // Process form data
    const result = await updateJobLog(formData)
    
    // Process signature if it's finished and we have a new signature
    let sigResult = null;
    if ((currentStatus === 'finished' || currentStatus === 'completed') && hasNewSignature && canvasRef.current) {
      const signatureDataUrl = canvasRef.current.toDataURL('image/png')
      sigResult = await saveCustomerSignoff(job.id, signatureDataUrl, rating, remarks)
    } else if ((currentStatus === 'finished' || currentStatus === 'completed') && job.customer_signature) {
      // Just update rating/remarks if they changed it
      sigResult = await saveCustomerSignoff(job.id, job.customer_signature, rating, remarks)
    }
    
    if (result?.error) {
      setError(result.error)
    } else if (sigResult?.error) {
      setError(sigResult.error)
    } else if (result?.success) {
      setSuccess("Job updated and saved successfully!")
      if (result.logId) setJustSavedLogId(result.logId)
    }
    
    setIsPending(false)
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
                } else {
                  const selected = logs.find(l => l.id === e.target.value)
                  setCurrentLog(selected)
                  setParts(selected?.parts_used || [])
                }
                setSuccess(null)
                setError(null)
              }}
              style={{ padding: "0.25rem 0.5rem", borderRadius: "var(--radius-sm)", border: "1px solid var(--border-color)" }}
            >
              {logs.map((l, i) => (
                <option key={l.id} value={l.id}>Visit {logs.length - i} ({new Date(l.updated_at).toLocaleDateString()})</option>
              ))}
              {!currentLog?.id && <option value="new">New Visit (Draft)</option>}
            </select>
            
            {currentLog?.id && (
              <button 
                type="button" 
                onClick={() => {
                  setCurrentLog(null)
                  setParts([])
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

      <form key={currentLog?.id || 'new'} action={handleSubmit} style={{ padding: "2rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        
        {error && <div style={{ color: "var(--danger)", padding: "1rem", backgroundColor: "var(--danger-bg)", borderRadius: "var(--radius-md)" }}>{error}</div>}
        {success && <div style={{ color: "var(--success)", padding: "1rem", backgroundColor: "rgba(16, 185, 129, 0.1)", borderRadius: "var(--radius-md)" }}>{success}</div>}

        <input type="hidden" name="jobId" value={job.id} />
        {currentLog?.id && <input type="hidden" name="logId" value={currentLog.id} />}
        <input type="hidden" name="partsUsed" value={JSON.stringify(parts)} />
        <input type="hidden" name="status" value={isFollowUp ? 'ongoing' : 'finished'} />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>

        {/* Timings */}
        <div>
          <label>Start Time (From Home)</label>
          <DateTimePicker name="startHome" defaultValue={toLocalISO(currentLog?.start_from_home)} disabled={isPending} />
        </div>

        <div>
          <label>Onsite Arrival Time</label>
          <DateTimePicker name="onsiteArrival" defaultValue={toLocalISO(currentLog?.onsite_arrival)} disabled={isPending} />
        </div>

        <div>
          <label>Activity Start Time</label>
          <DateTimePicker name="activityStart" defaultValue={toLocalISO(currentLog?.activity_start)} disabled={isPending} />
        </div>

        <div>
          <label>Activity End Time</label>
          <DateTimePicker name="activityEnd" defaultValue={toLocalISO(currentLog?.activity_end)} disabled={isPending} />
        </div>

        <div>
          <label>Onsite Depart Time</label>
          <DateTimePicker name="onsiteDepart" defaultValue={toLocalISO(currentLog?.onsite_depart)} disabled={isPending} />
        </div>

        <div>
          <label>End Time (Reached Home)</label>
          <DateTimePicker name="endHome" defaultValue={toLocalISO(currentLog?.end_reached_home)} disabled={isPending} />
        </div>

        {/* Parts */}
        <div style={{ gridColumn: "1 / -1" }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            <h3 style={{ margin: 0 }}>Parts Replaced / Installed</h3>
            <button type="button" onClick={addPart} disabled={isPending} className="btn btn-outline btn-sm" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Plus size={14} /> Add Part
            </button>
          </div>
          
          {parts.length === 0 ? (
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', fontStyle: 'italic', marginBottom: '1rem' }}>No parts recorded for this job. Click "Add Part" to record an installation or replacement.</div>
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
                      disabled={isPending} 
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
                      disabled={isPending} 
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
                      disabled={isPending} 
                      placeholder="Leave blank if fresh install" 
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={() => removePart(index)} 
                    disabled={isPending}
                    style={{ color: 'var(--danger)', padding: '0.5rem', backgroundColor: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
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
            disabled={isPending} 
            placeholder="Describe the activity performed..."
            style={{ minHeight: "150px" }}
          ></textarea>
        </div>
        
        {/* Job Conclusion section */}
        <div style={{ gridColumn: "1 / -1", backgroundColor: "var(--bg-main)", padding: "1.5rem", borderRadius: "var(--radius-md)", border: "1px solid var(--border-color)", marginTop: "1rem" }}>
          <h3 style={{ margin: "0 0 1rem 0", color: "var(--primary)" }}>Job Conclusion & Sign-off</h3>
          
          <div style={{ display: "grid", gap: "1.5rem" }}>
            
            <div style={{ padding: '1rem', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.75rem', color: 'var(--text-main)' }}>Ticket Status (After today's visit):</label>
              <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                <div 
                  onClick={() => setIsFollowUp(false)} 
                  style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', cursor: 'pointer', userSelect: 'none' }}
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
                  onClick={() => setIsFollowUp(true)} 
                  style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', cursor: 'pointer', userSelect: 'none' }}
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

              {isFollowUp ? (
                <div style={{ color: 'var(--text-muted)', fontStyle: 'italic', padding: '1rem', backgroundColor: 'white', borderRadius: 'var(--radius-md)' }}>
                  Signature and rating are not required for Follow up / Pending jobs. You can still save details and generate today's Service Report.
                </div>
              ) : (
                <>
                  <div>
                    <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Customer Signature</label>
                    {job.customer_signature && !hasNewSignature ? (
                      <div style={{ position: 'relative', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '1rem', backgroundColor: 'white', textAlign: 'center' }}>
                        <img src={job.customer_signature} alt="Customer Signature" style={{ maxHeight: '120px' }} />
                        <button 
                          type="button"
                          onClick={() => setHasNewSignature(true)}
                          className="btn btn-outline btn-sm"
                          style={{ position: 'absolute', top: '10px', right: '10px', fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
                        >
                          Resign
                        </button>
                        <div style={{ color: 'var(--success)', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                          <CheckCircle2 size={16} /> Signed on {new Date(job.customer_signed_at).toLocaleDateString()}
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
                          style={{ width: '100%', height: '200px', cursor: 'pointer', touchAction: 'none' }}
                          onPointerDown={startDrawing}
                          onPointerMove={draw}
                          onPointerUp={stopDrawing}
                          onPointerCancel={stopDrawing}
                          onPointerLeave={stopDrawing}
                        />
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
                          onClick={() => setRating(star)}
                          style={{ 
                            background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem',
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
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Any feedback on the service provided?"
                  style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', minHeight: '80px' }}
                />
              </div>
          </div>
        </div>
      </div>

      <button type="submit" className="btn btn-primary" disabled={isPending} style={{ marginTop: "1rem" }}>
        {isPending ? 'Saving...' : 'Save Details'}
      </button>
      </form>
    </div>
  )
}
