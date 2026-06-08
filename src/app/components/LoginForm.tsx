'use client'

import { useState } from 'react'
import { login } from '@/app/actions/auth'
import { Phone, Lock, Loader2 } from 'lucide-react'

export default function LoginForm() {
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(formData: FormData) {
    setIsPending(true)
    setError(null)

    const result = await login(formData)

    if (result?.error) {
      const msg = result.error.includes("Invalid login credentials") || result.error.includes("Invalid credentials")
        ? "Invalid mobile number or password. Please try again."
        : result.error
      setError(msg)
      setIsPending(false)
    }
  }

  return (
    <form action={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.125rem" }}>
      {error && (
        <div style={{
          padding: "0.75rem 1rem",
          backgroundColor: "var(--danger-bg)",
          color: "var(--danger)",
          borderRadius: "var(--radius-md)",
          fontSize: "0.8125rem",
          fontWeight: 500,
          border: "1px solid var(--danger-border)",
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
        }}>
          <span>⚠</span> {error}
        </div>
      )}

      {/* Mobile Number */}
      <div style={{ position: "relative" }}>
        <label htmlFor="email" style={{ marginBottom: "0.5rem" }}>Mobile Number</label>
        <div style={{ position: "relative" }}>
          <span style={{
            position: "absolute", left: "0.875rem", top: "50%", transform: "translateY(-50%)",
            color: "var(--text-subtle)", pointerEvents: "none",
          }}>
            <Phone size={15} />
          </span>
          <input
            type="text"
            id="email"
            name="email"
            placeholder="Enter your mobile number"
            required
            disabled={isPending}
            style={{ paddingLeft: "2.5rem" }}
          />
        </div>
      </div>

      {/* Password */}
      <div>
        <label htmlFor="password" style={{ marginBottom: "0.5rem" }}>Password</label>
        <div style={{ position: "relative" }}>
          <span style={{
            position: "absolute", left: "0.875rem", top: "50%", transform: "translateY(-50%)",
            color: "var(--text-subtle)", pointerEvents: "none",
          }}>
            <Lock size={15} />
          </span>
          <input
            type="password"
            id="password"
            name="password"
            placeholder="••••••••"
            required
            disabled={isPending}
            style={{ paddingLeft: "2.5rem" }}
          />
        </div>
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        disabled={isPending}
        style={{ width: "100%", marginTop: "0.375rem", padding: "0.75rem", fontSize: "0.9375rem" }}
      >
        {isPending ? (
          <>
            <Loader2 size={16} style={{ animation: "spin 0.75s linear infinite" }} />
            Signing in…
          </>
        ) : (
          "Sign In"
        )}
      </button>
    </form>
  )
}
