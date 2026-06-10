'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, 
  Menu, 
  X
} from 'lucide-react'
import LogoutButton from './LogoutButton'

export default function EngineerSidebar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setIsOpen(false)
  }, [pathname])

  return (
    <>
      {/* Mobile Topbar header */}
      <div className="mobile-topbar">
        <div className="sidebar-brand-logo">
          <Image src="/logo.png" alt="The Intellect" width={120} height={28} style={{ objectFit: 'contain' }} priority />
        </div>
        <button 
          onClick={() => setIsOpen(!isOpen)} 
          className="btn btn-outline" 
          style={{ padding: '0.4rem', borderRadius: 'var(--radius-md)' }}
          aria-label="Toggle Navigation Menu"
        >
          {isOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Backdrop overlay for mobile drawer */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.4)',
            backdropFilter: 'blur(4px)',
            zIndex: 95,
            transition: 'opacity 0.2s ease'
          }}
        />
      )}

      {/* Sidebar container */}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <Link href="/engineer" className="sidebar-brand-logo">
            <Image src="/logo.png" alt="The Intellect" width={150} height={36} style={{ objectFit: 'contain' }} priority />
          </Link>
          <button 
            className="mobile-only-btn" 
            onClick={() => setIsOpen(false)}
            style={{ 
              display: 'none', 
              padding: '0.4rem', 
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)' 
            }}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-menu">
          <Link 
            href="/engineer"
            className={`sidebar-link ${pathname === '/engineer' ? 'active' : ''}`}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </Link>
        </nav>

        <div className="sidebar-footer">
          <LogoutButton />
        </div>
      </aside>

      <style jsx global>{`
        @media (max-width: 768px) {
          .mobile-only-btn {
            display: block !important;
          }
        }
      `}</style>
    </>
  )
}
