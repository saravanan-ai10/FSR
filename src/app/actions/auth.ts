'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
  let email = formData.get('email') as string
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: 'Mobile number and password are required' }
  }

  // Map raw mobile number to internal auth email
  if (!email.includes('@')) {
    email = `${email}@datacenter.com`
  }

  const supabase = await createClient()

  const { error, data } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: error.message }
  }

  // Fetch user profile to determine role
  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single()

  if (profileError || !profileData) {
    return { error: 'Could not fetch user profile. Please contact the administrator.' }
  }

  // Redirect based on role
  if (profileData.role === 'owner' || profileData.role === 'admin') {
    redirect('/admin')
  } else {
    redirect('/engineer')
  }
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/')
  redirect('/')
}
