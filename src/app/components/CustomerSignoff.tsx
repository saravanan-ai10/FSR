'use client'

import { useRef, useState, useEffect } from 'react'
import { Star, X, Check, PenTool } from 'lucide-react'
import { saveCustomerSignoff } from '@/app/actions/execution'

export default function CustomerSignoff({ job, onComplete, onCancel }: { job: any, onComplete: () => void, onCancel: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  const [rating, setRating] = useState<number>(5)
  const [remarks, setRemarks] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasDrawn, setHasDrawn] = useState(false)
  
  const isDrawing = useRef(false)
  const lastPos = useRef({ x: 0, y: 0 })

  // High-resolution internal canvas size for crisp lines
  const CANVAS_W = 1200
  const CANVAS_H = 400

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    
    // Fill white background so it saves nicely to PNG
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
  }, [])

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    
    const rect = canvas.getBoundingClientRect()
    
    // Calculate scale factor between physical CSS pixels and internal canvas pixels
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
    
    // Capture pointer so fast drawing outside the canvas boundaries doesn't break
    canvas.setPointerCapture(e.pointerId)
    isDrawing.current = true
    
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
    setHasDrawn(true)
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
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)
    setHasDrawn(false)
  }

  const handleSave = async () => {
    if (!hasDrawn) {
      setError("Please provide a signature before saving.")
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return
    
    const signatureDataUrl = canvas.toDataURL('image/png')
    
    setIsSaving(true)
    setError(null)
    const result = await saveCustomerSignoff(job.id, signatureDataUrl, rating, remarks)
    setIsSaving(false)
    
    if (result.error) {
      setError(result.error)
    } else {
      onComplete()
    }
  }

  return (
    <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ margin: '0 0 0.5rem 0' }}>Customer Sign-off</h2>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Ticket #{job.ticket_number} &bull; {job.client?.name}</div>
      </div>

      {error && (
        <div style={{ padding: '1rem', backgroundColor: 'var(--danger-bg)', color: 'var(--danger)', borderRadius: 'var(--radius-md)' }}>
          {error}
        </div>
      )}

      <div>
        <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Customer Signature</label>
        <div style={{ 
          border: '2px dashed var(--border-color)', 
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          backgroundColor: '#ffffff',
          position: 'relative'
        }}>
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            style={{ 
              width: '100%', 
              height: '250px', 
              display: 'block',
              cursor: 'pointer', /* Changed from crosshair to avoid white cursor bug */
              touchAction: 'none' 
            }}
            onPointerDown={startDrawing}
            onPointerMove={draw}
            onPointerUp={stopDrawing}
            onPointerCancel={stopDrawing}
          />
          <button 
            onClick={clearCanvas}
            style={{ 
              position: 'absolute', top: '10px', right: '10px', 
              background: 'white', border: '1px solid #ccc', borderRadius: '4px',
              padding: '6px 10px', fontSize: '13px', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '4px', zIndex: 10,
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
            }}
          >
            <PenTool size={14} /> Clear
          </button>
        </div>
      </div>

      <div>
        <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Service Rating</label>
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              onClick={() => setRating(star)}
              style={{ 
                background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem',
                color: star <= rating ? '#f59e0b' : '#d1d5db'
              }}
            >
              <Star size={36} fill={star <= rating ? '#f59e0b' : 'none'} />
            </button>
          ))}
        </div>
      </div>

      <div>
        <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '0.5rem' }}>Remarks (Optional)</label>
        <textarea
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Any feedback on the service provided?"
          style={{ width: '100%', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', minHeight: '100px' }}
        />
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
        <button onClick={onCancel} className="btn btn-outline" style={{ flex: 1 }} disabled={isSaving}>
          Cancel
        </button>
        <button onClick={handleSave} className="btn btn-primary" style={{ flex: 2, display: 'flex', justifyContent: 'center', gap: '0.5rem' }} disabled={isSaving}>
          {isSaving ? 'Saving...' : <><Check size={18} /> Confirm & Sign</>}
        </button>
      </div>
    </div>
  )
}
