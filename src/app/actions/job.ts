'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { parseSGTInputToUTC } from '@/utils/timezone'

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

function roundToNearest15(dateString: string): string {
  if (!dateString) return dateString
  
  // Enforce SGT interpretation and convert to UTC
  const isoStr = parseSGTInputToUTC(dateString)
  if (!isoStr) return dateString
  
  const date = new Date(isoStr)
  const minutes = date.getUTCMinutes()
  const rounded = Math.round(minutes / 15) * 15
  date.setUTCMinutes(rounded)
  date.setUTCSeconds(0)
  date.setUTCMilliseconds(0)
  return date.toISOString()
}

export async function fetchNextTicketNumber() {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('jobs')
      .select('ticket_number')

    if (error) return { error: error.message }
    if (!data || data.length === 0) {
      return { ticketNo: '2002001' }
    }

    const numbers = data
      .map((j: any) => j.ticket_number)
      .filter((t: string) => /^\d+$/.test(t))
      .map((t: string) => parseInt(t, 10))
      .filter((n: number) => n >= 2002000 && n < 3000000)

    if (numbers.length === 0) {
      return { ticketNo: '2002001' }
    }

    const max = Math.max(...numbers)
    return { ticketNo: String(max + 1) }
  } catch (err: any) {
    return { error: err.message }
  }
}

async function resolveContractorId(adminSupabase: any, contractorId: string) {
  if (contractorId === 'self') {
    // Find or create 'Self' contractor
    const { data: existingSelf } = await adminSupabase
      .from('contractors')
      .select('id')
      .ilike('name', 'Self')
      .maybeSingle()
      
    if (existingSelf) {
      return { id: existingSelf.id, isSelf: true }
    }
    
    // Create 'Self' contractor
    const { data: newSelf, error: createError } = await adminSupabase
      .from('contractors')
      .insert({ name: 'Self' })
      .select('id')
      .single()
      
    if (createError) throw new Error("Failed to create Self contractor: " + createError.message)
    return { id: newSelf.id, isSelf: true }
  }
  
  // Verify existing contractor
  const { data: contractor } = await adminSupabase
    .from('contractors')
    .select('name')
    .eq('id', contractorId)
    .single()
    
  const isSelf = contractor?.name?.toLowerCase() === 'self'
  return { id: contractorId, isSelf }
}

export async function createJob(formData: FormData) {
  try {
    const { adminSupabase } = await verifyAdmin()

    const ticketNo = formData.get('ticketNo') as string
    const clientName = formData.get('clientName') as string
    const clientAddress = formData.get('clientAddress') as string
    const clientMapLink = formData.get('clientMapLink') as string
    const pocName = formData.get('pocName') as string
    const pocContact = formData.get('pocContact') as string
    const contractorId = formData.get('contractorId') as string
    const contractorTicketNo = formData.get('contractorTicketNo') as string
    const requestedTime = formData.get('requestedTime') as string
    const description = formData.get('description') as string
    
    // Multiple engineers selected
    const engineerIds = formData.getAll('engineerIds') as string[]

    if (!ticketNo || !clientName || !contractorId || !requestedTime || engineerIds.length === 0) {
      return { error: 'Ticket number, client name, contractor, date/time, and at least one engineer are required' }
    }

    // Resolve contractor ID and check if it is "Self"
    const { id: resolvedId, isSelf } = await resolveContractorId(adminSupabase, contractorId)
    const finalContractorTicketNo = isSelf ? null : (contractorTicketNo || null)

    if (!isSelf && !contractorTicketNo) {
      return { error: 'Contractor ticket number is required when contractor is not Self' }
    }

    // 1. Create the job record
    const { data: jobData, error: jobError } = await adminSupabase.from('jobs').insert({
      ticket_number: ticketNo,
      client_name: clientName,
      client_address: clientAddress || null,
      client_map_link: clientMapLink || null,
      poc_name: pocName || null,
      poc_contact: pocContact || null,
      contractor_id: resolvedId,
      contractor_ticket_number: finalContractorTicketNo,
      requested_start_time: roundToNearest15(requestedTime),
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
    const clientName = formData.get('clientName') as string
    const clientAddress = formData.get('clientAddress') as string
    const clientMapLink = formData.get('clientMapLink') as string
    const pocName = formData.get('pocName') as string
    const pocContact = formData.get('pocContact') as string
    const contractorId = formData.get('contractorId') as string
    const contractorTicketNo = formData.get('contractorTicketNo') as string
    const requestedTime = formData.get('requestedTime') as string
    const status = formData.get('status') as string
    const description = formData.get('description') as string
    const engineerIds = formData.getAll('engineerIds') as string[]

    if (!jobId || !ticketNo || !clientName || !contractorId || !requestedTime || !status || engineerIds.length === 0) {
      return { error: 'All fields and at least one engineer are required' }
    }

    // 1. Verify job is still scheduled, ongoing, or cancelled
    const { data: job } = await adminSupabase.from('jobs').select('status').eq('id', jobId).single()
    if (!job || (job.status !== 'scheduled' && job.status !== 'ongoing' && job.status !== 'cancelled')) {
      return { error: 'Only scheduled, ongoing, or cancelled jobs can be edited' }
    }

    // Resolve contractor ID and check if it is "Self"
    const { id: resolvedId, isSelf } = await resolveContractorId(adminSupabase, contractorId)
    const finalContractorTicketNo = isSelf ? null : (contractorTicketNo || null)

    if (!isSelf && !contractorTicketNo) {
      return { error: 'Contractor ticket number is required when contractor is not Self' }
    }

    // 2. Update job record
    const { error: jobError } = await adminSupabase.from('jobs').update({
      ticket_number: ticketNo,
      client_name: clientName,
      client_address: clientAddress || null,
      client_map_link: clientMapLink || null,
      poc_name: pocName || null,
      poc_contact: pocContact || null,
      contractor_id: resolvedId,
      contractor_ticket_number: finalContractorTicketNo,
      requested_start_time: roundToNearest15(requestedTime),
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
      .update({ requested_start_time: roundToNearest15(visitDate) })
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

export async function cancelTicket(jobId: string) {
  try {
    const { supabase, adminSupabase } = await verifyAdmin()

    if (!jobId) return { error: 'Job ID is required' }

    const { error } = await adminSupabase
      .from('jobs')
      .update({ status: 'cancelled' })
      .eq('id', jobId)

    if (error) throw error

    revalidatePath('/admin')
    revalidatePath('/admin/jobs')
    revalidatePath(`/admin/jobs/${jobId}`)
    revalidatePath('/engineer')
    return { success: 'Ticket cancelled successfully' }
  } catch (err: any) {
    return { error: err.message }
  }
}
