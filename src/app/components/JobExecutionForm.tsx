'use client'

import { useState } from 'react'
import { updateJobLog } from '@/app/actions/execution'

export default function JobExecutionForm({ job, log }: { job: any, log: any }) {
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  // Determine current progression
  const isFinished = job.status === 'completed' || job.status === 'finished'
  const isOngoing = job.status === 'ongoing' || isFinished

  // Convert UTC timestamp strings to local datetime-local format
  const toLocalISO = (dateStr: string) => {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  }

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    setSuccess(null)
    
    const result = await updateJobLog(formData)
    
    if (result?.error) {
      setError(result.error)
    } else if (result?.success) {
      setSuccess(result.success)
    }
    
    setIsPending(false)
  }

  return (
    <form action={handleSubmit} className="glass-panel" style={{ padding: "2rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      
      {error && <div style={{ color: "var(--danger)", padding: "1rem", backgroundColor: "var(--danger-bg)", borderRadius: "var(--radius-md)" }}>{error}</div>}
      {success && <div style={{ color: "var(--success)", padding: "1rem", backgroundColor: "rgba(16, 185, 129, 0.1)", borderRadius: "var(--radius-md)" }}>{success}</div>}

      <input type="hidden" name="jobId" value={job.id} />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        {/* Status */}
        <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: "1rem" }}>
          <label style={{ margin: 0, fontWeight: "bold" }}>Global Job Status:</label>
          <select name="status" defaultValue={job.status} disabled={isPending} style={{ width: "auto" }}>
            <option value="scheduled">Scheduled</option>
            <option value="ongoing">Ongoing</option>
            <option value="finished">Finished</option>
          </select>
        </div>

        {/* Timings */}
        <div>
          <label>Start Time (From Home)</label>
          <input type="datetime-local" name="startHome" defaultValue={toLocalISO(log?.start_from_home)} disabled={isPending} />
        </div>

        <div>
          <label>Onsite Arrival Time</label>
          <input type="datetime-local" name="onsiteArrival" defaultValue={toLocalISO(log?.onsite_arrival)} disabled={isPending} />
        </div>

        <div>
          <label>Activity Start Time</label>
          <input type="datetime-local" name="activityStart" defaultValue={toLocalISO(log?.activity_start)} disabled={isPending} />
        </div>

        <div>
          <label>Activity End Time</label>
          <input type="datetime-local" name="activityEnd" defaultValue={toLocalISO(log?.activity_end)} disabled={isPending} />
        </div>

        <div>
          <label>Onsite Depart Time</label>
          <input type="datetime-local" name="onsiteDepart" defaultValue={toLocalISO(log?.onsite_depart)} disabled={isPending} />
        </div>

        <div>
          <label>End Time (Reached Home)</label>
          <input type="datetime-local" name="endHome" defaultValue={toLocalISO(log?.end_reached_home)} disabled={isPending} />
        </div>

        {/* Details */}
        <div style={{ gridColumn: "1 / -1" }}>
          <label>Arrived Unit Serial Number</label>
          <input type="text" name="serialNumber" defaultValue={log?.arrived_serial_number} disabled={isPending} placeholder="e.g. 9JCCBZ1" />
        </div>

        <div style={{ gridColumn: "1 / -1" }}>
          <label>Activity Summary (Free text)</label>
          <textarea 
            name="summary" 
            defaultValue={log?.summary} 
            disabled={isPending} 
            placeholder="Describe the activity performed..."
            style={{ minHeight: "150px" }}
          ></textarea>
        </div>
      </div>

      <button type="submit" className="btn btn-primary" disabled={isPending} style={{ marginTop: "1rem" }}>
        {isPending ? 'Saving...' : 'Save Details'}
      </button>
    </form>
  )
}
