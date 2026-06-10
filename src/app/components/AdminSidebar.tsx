'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, 
  Briefcase, 
  Users, 
  FileText, 
  Database,
  Menu, 
  X,
  LogOut
} from 'lucide-react'
import LogoutButton from './LogoutButton'

const navItems = [
  { label: 'Dashboard',         href: '/admin',              icon: LayoutDashboard, exact: true },
  { label: 'Job Allocation',    href: '/admin/jobs',         icon: Briefcase,       exact: false },
  { label: 'Engineer Tracking', href: '/admin/engineers',    icon: Users,           exact: false },
  { label: 'Reports',           href: '/admin/reports',      icon: FileText,        exact: false },
  { label: 'Resource Master',   href: '/admin/resources',    icon: Database,        exact: false },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => { setIsOpen(false) }, [pathname])

  const isActive = (item: typeof navItems[0]) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href)

  return (
    <>
      {/* ── Mobile topbar ── */}
      <div className="mobile-topbar">
        <Link href="/admin" className="sidebar-brand-logo" style={{ border: 'none', boxShadow: 'none', padding: '0.25rem 0.5rem' }}>
          <Image src="/logo.png" alt="The Intellect" width={110} height={26} style={{ objectFit: 'contain' }} priority />
        </Link>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="btn btn-outline"
          style={{ padding: '0.4rem 0.6rem' }}
          aria-label="Toggle Navigation"
        >
          {isOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* ── Backdrop ── */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          style={{
            position: 'fixed', inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.35)',
            backdropFilter: 'blur(3px)',
            zIndex: 150,
          }}
        />
      )}

      {/* ── Sidebar ── */}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        {/* Brand */}
        <div className="sidebar-brand">
          <Link href="/admin" className="sidebar-brand-logo">
            <Image src="/logo.png" alt="The Intellect" width={140} height={32} style={{ objectFit: 'contain' }} priority />
          </Link>
          <button
            className="btn btn-ghost mobile-close-btn"
            onClick={() => setIsOpen(false)}
            style={{ padding: '0.35rem', display: 'none' }}
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar-menu">
          <div className="sidebar-section-label">Navigation</div>
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sidebar-link ${active ? 'active' : ''}`}
              >
                <Icon size={16} className="sidebar-icon" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="sidebar-section-label" style={{ marginTop: 0, marginBottom: '0.5rem' }}>Account</div>
          <LogoutButton />
        </div>
      </aside>
    </>
  )
}
