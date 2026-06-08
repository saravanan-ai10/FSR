'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'

// Verify user is an owner or admin before executing resource actions
async function verifyAccess(allowedRoles: string[]) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error("Unauthorized")

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile || !allowedRoles.includes(profile.role)) {
    throw new Error("Forbidden: Insufficient privileges")
  }
}

export async function createUser(formData: FormData) {
  const mobile = formData.get('email') as string
  const password = formData.get('password') as string
  const fullName = formData.get('fullName') as string
  const role = formData.get('role') as string

  try {
    // Only Owners can create Admins/Owners. Owners and Admins can create FEs and Interns.
    if (role === 'admin' || role === 'owner') {
      await verifyAccess(['owner'])
    } else {
      await verifyAccess(['owner', 'admin'])
    }

    const adminClient = createAdminClient()

    // Map raw mobile number to internal email format for Auth
    const authEmail = mobile.includes('@') ? mobile : `${mobile}@datacenter.com`

    // 1. Create the user in Auth
    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email: authEmail,
      password,
      email_confirm: true,
    })

    if (authError) return { error: authError.message }

    // 2. Add profile
    if (authData.user) {
      const { error: profileError } = await adminClient.from('profiles').insert({
        id: authData.user.id,
        email: mobile, // Store raw mobile number
        full_name: fullName,
        nickname: formData.get('nickname') || null,
        role: role
      })
      if (profileError) {
        await adminClient.auth.admin.deleteUser(authData.user.id) // Rollback
        return { error: profileError.message }
      }
    }

    revalidatePath('/admin/resources')
    return { success: `Successfully created ${role} account for ${fullName}` }

  } catch (err: any) {
    return { error: err.message }
  }
}

export async function createClientRecord(formData: FormData) {
  const name = formData.get('name') as string
  const email = formData.get('email') as string
  const phone = formData.get('phone') as string
  const address = formData.get('address') as string
  const googleMapLocation = formData.get('googleMapLocation') as string

  try {
    await verifyAccess(['owner', 'admin'])
    const supabase = await createClient()

    const { error } = await supabase.from('clients').insert({
      name,
      contact_email: email,
      contact_phone: phone,
      address,
      google_map_location: googleMapLocation
    })

    if (error) return { error: error.message }
    revalidatePath('/admin/resources')
    return { success: `Successfully added client ${name}` }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function createContractor(formData: FormData) {
  const name = formData.get('name') as string
  const email = formData.get('email') as string
  const phone = formData.get('phone') as string

  try {
    await verifyAccess(['owner', 'admin'])
    const supabase = await createClient()

    const { error } = await supabase.from('contractors').insert({
      name,
      contact_email: email,
      contact_phone: phone
    })

    if (error) return { error: error.message }
    revalidatePath('/admin/resources')
    return { success: `Successfully added contractor ${name}` }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function deleteUser(formData: FormData) {
  const userId = formData.get('userId') as string
  const role = formData.get('role') as string

  try {
    const supabase = await createClient()
    const { data: targetProfile } = await supabase.from('profiles').select('role').eq('id', userId).single()
    if (!targetProfile) return { error: 'Target user not found' }

    const targetRole = targetProfile.role

    if (targetRole === 'owner') {
      return { error: 'Owner accounts cannot be deleted' }
    }

    // Only Owners can delete Admins. Owners and Admins can delete FEs and Interns.
    if (targetRole === 'admin') {
      await verifyAccess(['owner'])
    } else {
      await verifyAccess(['owner', 'admin'])
    }

    const adminClient = createAdminClient()

    // 1. Delete from profiles (though CASCADE might handle this, it's safe)
    await adminClient.from('profiles').delete().eq('id', userId)

    // 2. Delete from Auth
    const { error: authError } = await adminClient.auth.admin.deleteUser(userId)
    if (authError) return { error: authError.message }

    revalidatePath('/admin/resources')
    return { success: `Successfully removed user` }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function deleteClient(formData: FormData) {
  const id = formData.get('id') as string

  try {
    await verifyAccess(['owner', 'admin'])
    const supabase = await createClient()

    const { error } = await supabase.from('clients').delete().eq('id', id)
    if (error) return { error: error.message }

    revalidatePath('/admin/resources')
    return { success: `Successfully removed client` }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function deleteContractor(formData: FormData) {
  const id = formData.get('id') as string

  try {
    await verifyAccess(['owner', 'admin'])
    const supabase = await createClient()

    const { error } = await supabase.from('contractors').delete().eq('id', id)
    if (error) return { error: error.message }

    revalidatePath('/admin/resources')
    return { success: `Successfully removed contractor` }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function updateUser(formData: FormData) {
  const userId = formData.get('userId') as string
  const fullName = formData.get('fullName') as string
  const role = formData.get('role') as string
  const nickname = formData.get('nickname') as string
  const mobile = formData.get('email') as string
  const password = formData.get('password') as string

  try {
    const supabase = await createClient()
    const { data: targetProfile } = await supabase.from('profiles').select('role, email').eq('id', userId).single()
    if (!targetProfile) return { error: 'Target user not found' }

    const targetRole = targetProfile.role

    if (targetRole === 'owner') {
      return { error: 'Owner accounts cannot be modified' }
    }

    if (targetRole === 'admin' || role === 'admin' || role === 'owner') {
      await verifyAccess(['owner'])
    } else {
      await verifyAccess(['owner', 'admin'])
    }

    const adminClient = createAdminClient()

    // 1. Update DB profile
    const { error: profileError } = await adminClient.from('profiles').update({
      full_name: fullName,
      nickname: nickname,
      role: role,
      email: mobile
    }).eq('id', userId)

    if (profileError) return { error: profileError.message }

    // 2. Update Auth record if email or password changed
    const authUpdateData: any = {}
    if (mobile && mobile !== targetProfile.email) {
      authUpdateData.email = mobile.includes('@') ? mobile : `${mobile}@datacenter.com`
      authUpdateData.email_confirm = true
    }
    if (password && password.trim() !== '') {
      authUpdateData.password = password
    }

    if (Object.keys(authUpdateData).length > 0) {
      const { error: authError } = await adminClient.auth.admin.updateUserById(userId, authUpdateData)
      if (authError) return { error: authError.message }
    }

    revalidatePath('/admin/resources')
    return { success: `Successfully updated user ${fullName}` }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function updateClientRecord(formData: FormData) {
  const id = formData.get('id') as string
  const name = formData.get('name') as string
  const email = formData.get('email') as string
  const phone = formData.get('phone') as string
  const address = formData.get('address') as string
  const googleMapLocation = formData.get('googleMapLocation') as string

  try {
    await verifyAccess(['owner', 'admin'])
    const supabase = await createClient()

    const { error } = await supabase.from('clients').update({
      name,
      contact_email: email,
      contact_phone: phone,
      address,
      google_map_location: googleMapLocation
    }).eq('id', id)

    if (error) return { error: error.message }
    revalidatePath('/admin/resources')
    return { success: `Successfully updated client ${name}` }
  } catch (err: any) {
    return { error: err.message }
  }
}

export async function updateContractor(formData: FormData) {
  const id = formData.get('id') as string
  const name = formData.get('name') as string
  const email = formData.get('email') as string
  const phone = formData.get('phone') as string

  try {
    await verifyAccess(['owner', 'admin'])
    const supabase = await createClient()

    const { error } = await supabase.from('contractors').update({
      name,
      contact_email: email,
      contact_phone: phone
    }).eq('id', id)

    if (error) return { error: error.message }
    revalidatePath('/admin/resources')
    return { success: `Successfully updated contractor ${name}` }
  } catch (err: any) {
    return { error: err.message }
  }
}
