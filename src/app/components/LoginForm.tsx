'use client'

import { useState } from 'react'
import { login } from '@/app/actions/auth'
import Image from 'next/image'

export default function LoginForm() {
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    
    const result = await login(formData)
    
    if (result?.error) {
      setError(result.error)
      setIsPending(false)
    }
    // If successful, the server action redirects automatically
  }

  if (isPending && !error) {
    return (
      <div className="loading-overlay">
        <div style={{ backgroundColor: "var(--primary)", padding: "1rem 2rem", borderRadius: "var(--radius-lg)" }}>
          <Image src="/logo.png" alt="Rapid Systemz" width={200} height={44} style={{ objectFit: "contain" }} priority />
        </div>
        <div className="loading-bar-container">
          <div className="loading-bar-progress"></div>
        </div>
        <p style={{ marginTop: "1rem", color: "var(--text-muted)", fontSize: "0.875rem", fontWeight: "500" }}>Authenticating...</p>
      </div>
    )
  }

  return (
    <form action={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      {error && (
        <div style={{ padding: "0.75rem", backgroundColor: "var(--danger-bg)", color: "var(--danger)", borderRadius: "var(--radius-md)", fontSize: "0.875rem" }}>
          {error}
        </div>
      )}
      
      <div>
        <label htmlFor="email">Email Address</label>
        <input type="email" id="email" name="email" placeholder="engineer@datacenter.com" required disabled={isPending} />
      </div>
      
      <div>
        <label htmlFor="password">Password</label>
        <input type="password" id="password" name="password" placeholder="••••••••" required disabled={isPending} />
      </div>

      <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "0.5rem" }} disabled={isPending}>
        Sign In
      </button>
    </form>
  )
}
