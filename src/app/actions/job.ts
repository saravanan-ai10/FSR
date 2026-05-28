'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'

// Verify user is an owner or admin
async function verifyAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || (profile.role !== 'owner' && profile.role !== 'admin')) {
    throw new Error("Forbidden: Insufficient privileges")
  }
  const adminSupabase = createAdminClient()
  return { supabase, adminSupabase, user }
}

export async function createJob(formData: FormData) {
  try {
    const { adminSupabase } = await verifyAdmin()

    const ticketNo = formData.get('ticketNo') as string
    const clientId = formData.get('clientId') as string
    const contractorId = formData.get('contractorId') as string
    const requestedTime = formData.get('requestedTime') as string
    const description = formData.get('description') as string
    
    // Multiple engineers selected
    const engineerIds = formData.getAll('engineerIds') as string[]

    if (!ticketNo || !clientId || !contractorId || !requestedTime || engineerIds.length === 0) {
      return { error: 'All fields and at least one engineer are required' }
    }

    // 1. Create the job record
    const { data: jobData, error: jobError } = await adminSupabase.from('jobs').insert({
      ticket_number: ticketNo,
      client_id: clientId,
      contractor_id: contractorId,
      requested_start_time: new Date(requestedTime).toISOString(),
      status: 'scheduled',
      description
    }).select().single()

    if (jobError) return { error: jobError.message }

    // 2. Allocate the job to engineers
    const allocations = engineerIds.map(engId => ({
      job_id: jobData.id,
      engineer_id: engId
    }))

    const { error: allocError } = await adminSupabase.from('job_allocations').insert(allocations)
    if (allocError) {
      // Rollback job creation just in case
      await adminSupabase.from('jobs').delete().eq('id', jobData.id)
      return { error: allocError.message }
    }

    revalidatePath('/admin')
    revalidatePath('/admin/jobs')
    return { success: `Successfully created Job ${ticketNo}` }

  } catch (err: any) {
    return { error: err.message }
  }
}

export async function deleteJob(jobId: string) {
  try {
    const { adminSupabase } = await verifyAdmin()

    // Delete allocations first
    await adminSupabase.from('job_allocations').delete().eq('job_id', jobId)
    
    // Delete logs
    await adminSupabase.from('job_logs').delete().eq('job_id', jobId)

    // Delete the job
    const { error: jobError } = await adminSupabase.from('jobs').delete().eq('id', jobId)

    if (jobError) return { error: jobError.message }

    revalidatePath('/admin')
    revalidatePath('/admin/jobs')
    return { success: true }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function updateJobAllocations(formData: FormData) {
  try {
    const { adminSupabase } = await verifyAdmin()
    
    const jobId = formData.get('jobId') as string
    const engineerIds = formData.getAll('engineerIds') as string[]

    if (!jobId || engineerIds.length === 0) {
      return { error: 'Job ID and at least one engineer are required' }
    }

    // 1. Verify job is still scheduled
    const { data: job } = await adminSupabase.from('jobs').select('status').eq('id', jobId).single()
    if (!job || job.status !== 'scheduled') {
      return { error: 'Only scheduled jobs can have their allocations edited' }
    }

    // 2. Delete existing allocations
    await adminSupabase.from('job_allocations').delete().eq('job_id', jobId)

    // 3. Insert new allocations
    const allocations = engineerIds.map(engId => ({
      job_id: jobId,
      engineer_id: engId
    }))

    const { error: allocError } = await adminSupabase.from('job_allocations').insert(allocations)
    if (allocError) throw allocError

    revalidatePath('/admin')
    revalidatePath(`/admin/jobs/${jobId}`)
    return { success: 'Allocations updated successfully' }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function updateJobDetails(formData: FormData) {
  try {
    const { adminSupabase } = await verifyAdmin()
    
    const jobId = formData.get('jobId') as string
    const ticketNo = formData.get('ticketNo') as string
    const clientId = formData.get('clientId') as string
    const contractorId = formData.get('contractorId') as string
    const requestedTime = formData.get('requestedTime') as string
    const status = formData.get('status') as string
    const description = formData.get('description') as string
    const engineerIds = formData.getAll('engineerIds') as string[]

    if (!jobId || !ticketNo || !clientId || !contractorId || !requestedTime || !status || engineerIds.length === 0) {
      return { error: 'All fields and at least one engineer are required' }
    }

    // 1. Verify job is still scheduled or ongoing
    const { data: job } = await adminSupabase.from('jobs').select('status').eq('id', jobId).single()
    if (!job || (job.status !== 'scheduled' && job.status !== 'ongoing')) {
      return { error: 'Only scheduled or ongoing jobs can be edited' }
    }

    // 2. Update job record
    const { error: jobError } = await adminSupabase.from('jobs').update({
      ticket_number: ticketNo,
      client_id: clientId,
      contractor_id: contractorId,
      requested_start_time: new Date(requestedTime).toISOString(),
      status: status,
      description
    }).eq('id', jobId)

    if (jobError) throw jobError

    // 3. Delete existing allocations
    await adminSupabase.from('job_allocations').delete().eq('job_id', jobId)

    // 4. Insert new allocations
    const allocations = engineerIds.map(engId => ({
      job_id: jobId,
      engineer_id: engId
    }))

    const { error: allocError } = await adminSupabase.from('job_allocations').insert(allocations)
    if (allocError) throw allocError

    revalidatePath('/admin')
    revalidatePath('/admin/jobs')
    revalidatePath(`/admin/jobs/${jobId}`)
    return { success: 'Job updated successfully' }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function scheduleFollowUpVisit(formData: FormData) {
  try {
    const { supabase, adminSupabase } = await verifyAdmin()

    const jobId = formData.get('jobId') as string
    const visitDate = formData.get('visitDate') as string
    const engineerIds = formData.getAll('engineerIds') as string[]

    if (!jobId || !visitDate || engineerIds.length === 0) {
      return { error: 'Job ID, visit date, and at least one engineer are required' }
    }

    // Verify job is ongoing (follow-up pending)
    const { data: job } = await supabase.from('jobs').select('status').eq('id', jobId).single()
    if (!job || job.status !== 'ongoing') {
      return { error: 'Only ongoing (follow-up pending) jobs can be rescheduled this way' }
    }

    // 1. Update the job's requested_start_time to the new visit date
    const { error: jobError } = await adminSupabase
      .from('jobs')
      .update({ requested_start_time: new Date(visitDate).toISOString() })
      .eq('id', jobId)
    if (jobError) throw jobError

    // 2. Add new allocations (preserve existing ones so they can access historical logs)
    const { data: existingAllocations } = await supabase.from('job_allocations').select('engineer_id').eq('job_id', jobId)
    const existingIds = existingAllocations?.map((a: any) => a.engineer_id) || []
    
    const newAllocations = engineerIds
      .filter(id => !existingIds.includes(id))
      .map(engId => ({ job_id: jobId, engineer_id: engId }))
      
    if (newAllocations.length > 0) {
      const { error: allocError } = await adminSupabase.from('job_allocations').insert(newAllocations)
      if (allocError) throw allocError
    }

    revalidatePath('/admin')
    revalidatePath('/admin/jobs')
    revalidatePath(`/admin/jobs/${jobId}`)
    revalidatePath('/engineer')
    return { success: 'Follow-up visit scheduled successfully' }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function lockTicket(jobId: string) {
  try {
    const { supabase, adminSupabase } = await verifyAdmin()

    if (!jobId) return { error: 'Job ID is required' }

    const { error } = await adminSupabase
      .from('jobs')
      .update({ status: 'completed' })
      .eq('id', jobId)

    if (error) throw error

    revalidatePath('/admin')
    revalidatePath('/admin/jobs')
    revalidatePath(`/admin/jobs/${jobId}`)
    revalidatePath('/engineer')
    return { success: 'Ticket locked successfully' }
  } catch (err: any) {
    return { error: err.message }
  }
}
