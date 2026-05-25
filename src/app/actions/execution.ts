'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'

async function verifyEngineer() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || (profile.role !== 'fe' && profile.role !== 'intern')) {
    throw new Error("Forbidden: Insufficient privileges")
  }
  return { supabase, user }
}

export async function updateJobLog(formData: FormData) {
  try {
    const { supabase, user } = await verifyEngineer()

    const jobId = formData.get('jobId') as string
    
    // Only parse the fields that are provided
    const startHome = formData.get('startHome') as string
    const onsiteArrival = formData.get('onsiteArrival') as string
    const activityStart = formData.get('activityStart') as string
    const activityEnd = formData.get('activityEnd') as string
    const onsiteDepart = formData.get('onsiteDepart') as string
    const endHome = formData.get('endHome') as string

    // Summary and serial number
    const summary = formData.get('summary') as string
    const serialNumber = formData.get('serialNumber') as string

    // Status can be updated by the engineer (ongoing -> finished)
    const status = formData.get('status') as string

    // 1. Check if a log entry already exists for this engineer and job
    const { data: existingLog } = await supabase
      .from('job_logs')
      .select('id')
      .eq('job_id', jobId)
      .eq('engineer_id', user.id)
      .single()

    const logData: any = {
      job_id: jobId,
      engineer_id: user.id,
      updated_at: new Date().toISOString()
    }

    if (startHome) logData.start_from_home = new Date(startHome).toISOString()
    if (onsiteArrival) logData.onsite_arrival = new Date(onsiteArrival).toISOString()
    if (activityStart) logData.activity_start = new Date(activityStart).toISOString()
    if (activityEnd) logData.activity_end = new Date(activityEnd).toISOString()
    if (onsiteDepart) logData.onsite_depart = new Date(onsiteDepart).toISOString()
    if (endHome) logData.end_reached_home = new Date(endHome).toISOString()
    
    // Add new fields to the individual log
    if (summary) logData.summary = summary
    if (serialNumber) logData.arrived_serial_number = serialNumber

    if (existingLog) {
      const { error: updateError } = await supabase
        .from('job_logs')
        .update(logData)
        .eq('id', existingLog.id)
      
      if (updateError) throw updateError
    } else {
      const { error: insertError } = await supabase
        .from('job_logs')
        .insert(logData)
      
      if (insertError) throw insertError
    }

    // 2. Update the main Job record status
    const jobUpdate: any = {}
    if (status) jobUpdate.status = status
    if (activityStart) jobUpdate.actual_start_time = new Date(activityStart).toISOString()
    if (activityEnd) jobUpdate.actual_end_time = new Date(activityEnd).toISOString()

    if (Object.keys(jobUpdate).length > 0) {
      const { error: jobUpdateError } = await supabase
        .from('jobs')
        .update(jobUpdate)
        .eq('id', jobId)
      
      if (jobUpdateError) throw jobUpdateError
    }

    revalidatePath('/engineer')
    revalidatePath(`/engineer/jobs/${jobId}`)
    return { success: 'Job details updated successfully' }

  } catch (err: any) {
    return { error: err.message }
  }
}
