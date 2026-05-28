'use client'

import { logout } from '@/app/actions/auth'
import { LogOut } from 'lucide-react'

export default function LogoutButton({ className, style }: { className?: string, style?: React.CSSProperties }) {
  return (
    <button
      onClick={() => logout()}
      className={className || "btn btn-ghost"}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.5rem',
        width: '100%',
        color: 'var(--text-muted)',
        fontSize: '0.875rem',
        fontWeight: 500,
        ...style
      }}
    >
      <LogOut size={15} />
      <span>Sign Out</span>
    </button>
  )
}
