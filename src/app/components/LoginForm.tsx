'use client'

import { useState } from 'react'
import { login } from '@/app/actions/auth'

export default function LoginForm() {
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)
    
    const result = await login(formData)
    
    if (result?.error) {
      const errorMessage = result.error.includes("Invalid login credentials") || result.error.includes("Invalid credentials")
        ? "Invalid username or password"
        : result.error;
      
      setError(errorMessage)
      alert(errorMessage)
      setIsPending(false)
    }
    // If successful, the server action redirects automatically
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

      <button 
        type="submit" 
        className="btn btn-primary" 
        style={{ 
          width: "100%", 
          marginTop: "0.5rem",
          backgroundColor: isPending ? "#666" : "",
          opacity: isPending ? 0.8 : 1,
          cursor: isPending ? "wait" : "pointer",
          transition: "all 0.3s ease"
        }} 
        disabled={isPending}
      >
        {isPending ? "Signing you in..." : "Sign In"}
      </button>
    </form>
  )
}
