'use client'

import { useCallback, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Filter } from 'lucide-react'

interface Resource {
  id: string;
  name?: string;
  full_name?: string;
}

export default function ReportsFilter({ clients, engineers }: { clients: Resource[], engineers: Resource[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [filterType, setFilterType] = useState(
    searchParams.has('startDate') ? 'custom' : searchParams.has('month') ? 'month' : 'all'
  )

  const currentMonth = searchParams.get('month') || ''
  const currentStartDate = searchParams.get('startDate') || ''
  const currentEndDate = searchParams.get('endDate') || ''
  const currentClient = searchParams.get('clientId') || ''
  const currentEngineer = searchParams.get('engineerId') || ''

  const createQueryString = useCallback(
    (paramsToUpdate: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString())
      Object.entries(paramsToUpdate).forEach(([key, value]) => {
        if (value === null || value === '') {
          params.delete(key)
        } else {
          params.set(key, value)
        }
      })
      return params.toString()
    },
    [searchParams]
  )

  const handleFilterTypeChange = (type: string) => {
    setFilterType(type)
    if (type === 'all') {
      router.push(pathname + '?' + createQueryString({ month: null, startDate: null, endDate: null }))
    } else if (type === 'month') {
      router.push(pathname + '?' + createQueryString({ startDate: null, endDate: null }))
    } else if (type === 'custom') {
      router.push(pathname + '?' + createQueryString({ month: null }))
    }
  }

  const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    router.push(pathname + '?' + createQueryString({ month: e.target.value, startDate: null, endDate: null }))
  }

  const handleDateChange = (type: 'startDate' | 'endDate', val: string) => {
    router.push(pathname + '?' + createQueryString({ [type]: val, month: null }))
  }

  return (
    <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontWeight: 'bold' }}>
        <Filter size={18} /> Report Filters
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'end' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Date Range</label>
          <select value={filterType} onChange={(e) => handleFilterTypeChange(e.target.value)} style={{ width: '100%' }}>
            <option value="all">All Time</option>
            <option value="month">By Month</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>

        {filterType === 'month' && (
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Select Month</label>
            <input type="month" value={currentMonth} onChange={handleMonthChange} style={{ width: '100%' }} />
          </div>
        )}

        {filterType === 'custom' && (
          <>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Start Date</label>
              <input type="date" value={currentStartDate} onChange={(e) => handleDateChange('startDate', e.target.value)} style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>End Date</label>
              <input type="date" value={currentEndDate} onChange={(e) => handleDateChange('endDate', e.target.value)} style={{ width: '100%' }} />
            </div>
          </>
        )}

        <div>
          <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Client</label>
          <select value={currentClient} onChange={(e) => router.push(pathname + '?' + createQueryString({ clientId: e.target.value }))} style={{ width: '100%' }}>
            <option value="">All Clients</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Engineer</label>
          <select value={currentEngineer} onChange={(e) => router.push(pathname + '?' + createQueryString({ engineerId: e.target.value }))} style={{ width: '100%' }}>
            <option value="">All Engineers</option>
            {engineers.map(e => (
              <option key={e.id} value={e.id}>{e.full_name}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
