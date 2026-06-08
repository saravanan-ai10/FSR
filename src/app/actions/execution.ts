'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'

async function verifyEngineer() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || !['fe', 'intern', 'admin', 'owner'].includes(profile.role)) {
    throw new Error("Forbidden: Insufficient privileges")
  }
  const adminSupabase = createAdminClient()
  return { supabase, adminSupabase, user, role: profile.role }
}

function roundToNearest15(dateString: string): string {
  if (!dateString) return dateString
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return dateString
  const minutes = date.getUTCMinutes()
  const rounded = Math.round(minutes / 15) * 15
  date.setUTCMinutes(rounded)
  date.setUTCSeconds(0)
  date.setUTCMilliseconds(0)
  return date.toISOString()
}

export async function updateJobLog(formData: FormData) {
  try {
    const { supabase, adminSupabase, user, role } = await verifyEngineer()
    const isAdmin = role === 'admin' || role === 'owner'

    const jobId = formData.get('jobId') as string
    
    if (!isAdmin) {
      // Check if engineer is allocated to this job
      const { data: allocation } = await supabase
        .from('job_allocations')
        .select('id')
        .eq('job_id', jobId)
        .eq('engineer_id', user.id)
        .single()

      if (!allocation) throw new Error("Forbidden: Not allocated to this job")
    }
    
    // Verify job is not locked
    const { data: job } = await supabase
      .from('jobs')
      .select('status, actual_start_time')
      .eq('id', jobId)
      .single()
      
    if (!job || job.status === 'completed') {
      throw new Error("Forbidden: Cannot modify a locked/completed job.")
    }

    // Only parse the fields that are provided
    const startHome = formData.get('startHome') as string
    const onsiteArrival = formData.get('onsiteArrival') as string
    const activityStart = formData.get('activityStart') as string
    const activityEnd = formData.get('activityEnd') as string
    const onsiteDepart = formData.get('onsiteDepart') as string
    const endHome = formData.get('endHome') as string

    // Summary and serial number
    const summary = formData.get('summary') as string
    const partsUsed = formData.get('partsUsed') as string

    // Status can be updated by the engineer (ongoing -> finished)
    const status = formData.get('status') as string
    if (status && !['ongoing', 'finished'].includes(status)) {
       throw new Error("Forbidden: Invalid status transition")
    }

    const logId = formData.get('logId') as string

    const logData: any = {
      job_id: jobId,
      engineer_id: user.id,
      updated_at: new Date().toISOString()
    }

    if (startHome) logData.start_from_home = roundToNearest15(startHome)
    if (onsiteArrival) logData.onsite_arrival = roundToNearest15(onsiteArrival)
    if (activityStart) logData.activity_start = roundToNearest15(activityStart)
    if (activityEnd) logData.activity_end = roundToNearest15(activityEnd)
    if (onsiteDepart) logData.onsite_depart = roundToNearest15(onsiteDepart)
    if (endHome) logData.end_reached_home = roundToNearest15(endHome)
    
    // Add new fields to the individual log
    if (summary !== null) logData.summary = summary
    if (partsUsed !== null) {
      try {
        logData.parts_used = JSON.parse(partsUsed)
      } catch (e) {
        console.error("Failed to parse parts used", e)
      }
    }
    let finalLogId = logId

    if (!finalLogId) {
      // Find the most recent log for this job and engineer to prevent duplicate logs on rapid clicks
      const { data: latestLogs } = await adminSupabase
        .from('job_logs')
        .select('id, onsite_depart, end_reached_home')
        .eq('job_id', jobId)
        .eq('engineer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)

      if (latestLogs && latestLogs.length > 0) {
        const latestLog = latestLogs[0]
        const isCompleted = latestLog.onsite_depart || latestLog.end_reached_home
        if (!isCompleted) {
          finalLogId = latestLog.id
        }
      }
    }

    if (finalLogId) {
      let query = adminSupabase
        .from('job_logs')
        .update(logData)
        .eq('id', finalLogId)

      if (!isAdmin) {
        query = query.eq('engineer_id', user.id) // Ensure engineers only update their own logs
      }
      
      const { error: updateError } = await query
      if (updateError) throw updateError
    } else {
      const { data: newLog, error: insertError } = await adminSupabase
        .from('job_logs')
        .insert(logData)
        .select('id')
        .single()
      
      if (insertError) throw insertError
      finalLogId = newLog.id
    }

    // 2. Update the main Job record status
    const jobUpdate: any = {}
    if (status) jobUpdate.status = status
    if (activityStart && !job.actual_start_time) {
      jobUpdate.actual_start_time = roundToNearest15(activityStart)
    }
    if (activityEnd) jobUpdate.actual_end_time = roundToNearest15(activityEnd)

    if (Object.keys(jobUpdate).length > 0) {
      const { error: jobUpdateError } = await adminSupabase
        .from('jobs')
        .update(jobUpdate)
        .eq('id', jobId)
      
      if (jobUpdateError) throw jobUpdateError
    }

    // Update global engineer status if they have arrived or departed
    if (onsiteDepart) {
      await adminSupabase.from('profiles').update({
        engineer_status: 'free',
        active_job_id: null,
        status_updated_at: new Date().toISOString()
      }).eq('id', user.id)
    } else if (onsiteArrival && status !== 'finished' && status !== 'completed') {
      await adminSupabase.from('profiles').update({
        engineer_status: 'onsite',
        active_job_id: jobId,
        status_updated_at: new Date().toISOString()
      }).eq('id', user.id)
    }

    if (status === 'finished') {
      const { data: allocations } = await supabase
        .from('job_allocations')
        .select('engineer_id')
        .eq('job_id', jobId)
        
      const engineerIds = allocations?.map(a => a.engineer_id) || [user.id]
      
      await adminSupabase.from('profiles').update({
        engineer_status: 'free',
        active_job_id: null,
        status_updated_at: new Date().toISOString()
      }).in('id', engineerIds)
    }

    revalidatePath('/engineer')
    revalidatePath(`/engineer/jobs/${jobId}`)
    return { success: 'Job details updated successfully', logId: finalLogId }

  } catch (err: any) {
    return { error: err.message }
  }
}

export async function saveCustomerSignoff(
  jobId: string, 
  signatureDataUrl: string, 
  rating: number, 
  remarks: string,
  feSignatureDataUrl?: string
) {
  try {
    const { supabase, adminSupabase, user, role } = await verifyEngineer()
    const isAdmin = role === 'admin' || role === 'owner'
    
    if (!isAdmin) {
      // Check if engineer is allocated to this job
      const { data: allocation } = await supabase
        .from('job_allocations')
        .select('id')
        .eq('job_id', jobId)
        .eq('engineer_id', user.id)
        .single()

      if (!allocation) throw new Error("Forbidden: Not allocated to this job")
    }
    
    // Verify job is not locked
    const { data: job } = await supabase
      .from('jobs')
      .select('status, customer_signature')
      .eq('id', jobId)
      .single()
      
    if (!job || job.status === 'completed') {
      throw new Error("Forbidden: Cannot sign off a locked/completed job.")
    }
    if (job.customer_signature && !feSignatureDataUrl) {
      // If we are just updating rating, allow it
      // throw new Error("A signature already exists for this job.")
    }
    const updatePayload: any = {
      customer_signature: signatureDataUrl,
      customer_rating: rating,
      customer_remarks: remarks,
      customer_signed_at: new Date().toISOString()
    }
    if (feSignatureDataUrl) {
      updatePayload.engineer_signature = feSignatureDataUrl
    }
    
    const { error } = await adminSupabase
      .from('jobs')
      .update(updatePayload)
      .eq('id', jobId)

    if (error) throw error

    revalidatePath('/engineer')
    revalidatePath(`/engineer/jobs/${jobId}`)
    return { success: 'Report signed successfully' }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function updateEngineerSiteStatus(jobId: string, status: 'onsite' | 'free') {
  try {
    const { supabase, adminSupabase, user, role } = await verifyEngineer()
    const isAdmin = role === 'admin' || role === 'owner'

    if (status === 'onsite' && !isAdmin) {
      const { data: allocation } = await supabase
        .from('job_allocations')
        .select('id')
        .eq('job_id', jobId)
        .eq('engineer_id', user.id)
        .single()
      
      if (!allocation) throw new Error("Forbidden: Not allocated to this job")
    }

    await adminSupabase
      .from('profiles')
      .update({
        engineer_status: status,
        active_job_id: status === 'onsite' ? jobId : null,
        status_updated_at: new Date().toISOString()
      })
      .eq('id', user.id)

    // Capture rounded arrival/departure times in job logs
    const nowStr = new Date().toISOString()
    const roundedNow = roundToNearest15(nowStr)

    // Check if there is an existing log for this job and engineer
    const { data: latestLogs } = await adminSupabase
      .from('job_logs')
      .select('*')
      .eq('job_id', jobId)
      .eq('engineer_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(1)

    if (status === 'onsite') {
      if (latestLogs && latestLogs.length > 0) {
        const latestLog = latestLogs[0]
        const isCompleted = latestLog.onsite_depart || latestLog.end_reached_home
        
        if (isCompleted) {
          // Create a new log for the new visit
          await adminSupabase
            .from('job_logs')
            .insert({
              job_id: jobId,
              engineer_id: user.id,
              onsite_arrival: roundedNow,
              updated_at: nowStr
            })
        } else {
          // Update the current log's onsite_arrival if it is not set (or always set it)
          await adminSupabase
            .from('job_logs')
            .update({
              onsite_arrival: roundedNow,
              updated_at: nowStr
            })
            .eq('id', latestLog.id)
        }
      } else {
        // Insert new log
        await adminSupabase
          .from('job_logs')
          .insert({
            job_id: jobId,
            engineer_id: user.id,
            onsite_arrival: roundedNow,
            updated_at: nowStr
          })
      }
    } else if (status === 'free') {
      if (latestLogs && latestLogs.length > 0) {
        const latestLog = latestLogs[0]
        const isCompleted = latestLog.end_reached_home
        
        if (!isCompleted) {
          await adminSupabase
            .from('job_logs')
            .update({
              onsite_depart: roundedNow,
              updated_at: nowStr
            })
            .eq('id', latestLog.id)
        }
      }
    }

    revalidatePath('/admin/engineers')
    revalidatePath(`/engineer/jobs/${jobId}`)
    return { success: true }
  } catch (err: any) {
    return { error: err.message }
  }
}
