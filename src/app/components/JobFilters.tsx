'use client'

import { useCallback, useState } from 'react'
import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { Filter } from 'lucide-react'

interface Resource {
  id: string;
  name?: string;
}

export default function JobFilters({ contractors }: { contractors: Resource[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [filterType, setFilterType] = useState(
    searchParams.has('startDate') ? 'custom' : searchParams.has('month') ? 'month' : 'all'
  )

  const currentMonth = searchParams.get('month') || ''
  const currentStartDate = searchParams.get('startDate') || ''
  const currentEndDate = searchParams.get('endDate') || ''
  const currentContractor = searchParams.get('contractorId') || ''

  const createQueryString = useCallback(
    (paramsToUpdate: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString())
      Object.entries(paramsToUpdate).forEach(([key, value]) => {
        if (value === null) {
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
    const val = e.target.value
    if (val) {
      router.push(pathname + '?' + createQueryString({ month: val, startDate: null, endDate: null }))
    } else {
      router.push(pathname + '?' + createQueryString({ month: null }))
    }
  }

  const handleDateChange = (type: 'startDate' | 'endDate', val: string) => {
    if (val) {
      router.push(pathname + '?' + createQueryString({ [type]: val, month: null }))
    } else {
      router.push(pathname + '?' + createQueryString({ [type]: null }))
    }
  }

  const handleContractorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value
    if (val) {
      router.push(pathname + '?' + createQueryString({ contractorId: val }))
    } else {
      router.push(pathname + '?' + createQueryString({ contractorId: null }))
    }
  }

  return (
    <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontWeight: 'bold' }}>
        <Filter size={18} /> Filters
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'end' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Date Filter</label>
          <select 
            value={filterType} 
            onChange={(e) => handleFilterTypeChange(e.target.value)}
            style={{ width: '100%' }}
          >
            <option value="all">All Dates</option>
            <option value="month">By Month</option>
            <option value="custom">Custom Range</option>
          </select>
        </div>

        {filterType === 'month' && (
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Select Month</label>
            <input 
              type="month" 
              value={currentMonth} 
              onChange={handleMonthChange}
              style={{ width: '100%' }}
            />
          </div>
        )}

        {filterType === 'custom' && (
          <>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Start Date</label>
              <input 
                type="date" 
                value={currentStartDate} 
                onChange={(e) => handleDateChange('startDate', e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>End Date</label>
              <input 
                type="date" 
                value={currentEndDate} 
                onChange={(e) => handleDateChange('endDate', e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
          </>
        )}

        <div>
          <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Main Contractor</label>
          <select value={currentContractor} onChange={handleContractorChange} style={{ width: '100%' }}>
            <option value="">All Contractors</option>
            {contractors.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

      </div>
    </div>
  )
}
