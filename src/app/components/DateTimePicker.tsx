'use client'

import { useState, useEffect } from 'react'

interface DateTimePickerProps {
  name?: string
  value?: string
  defaultValue?: string
  required?: boolean
  disabled?: boolean
  onChange?: (value: string) => void
}

export default function DateTimePicker({
  name,
  value,
  defaultValue = '',
  required = false,
  disabled = false,
  onChange,
}: DateTimePickerProps) {
  // Parse date string into local date, hour, and minute fields
  const parseDateTime = (val: string) => {
    if (!val) return { date: '', hour: '09', minute: '00' }
    
    let parsedDate: Date
    if (val.includes('T') && val.split('T')[1]?.length <= 8) {
      // It is already a local format YYYY-MM-DDThh:mm (no offset/UTC designator)
      // Parse local time directly to avoid timezone shift
      const parts = val.split('T')
      const [yr, mo, dy] = parts[0].split('-').map(Number)
      const [hr, mn] = parts[1].split(':').map(Number)
      parsedDate = new Date(yr, mo - 1, dy, hr, mn || 0, 0, 0)
    } else {
      parsedDate = new Date(val)
    }
    
    if (isNaN(parsedDate.getTime())) {
      return { date: '', hour: '09', minute: '00' }
    }

    const year = parsedDate.getFullYear()
    const month = String(parsedDate.getMonth() + 1).padStart(2, '0')
    const day = String(parsedDate.getDate()).padStart(2, '0')
    const hour = String(parsedDate.getHours()).padStart(2, '0')
    const mins = parsedDate.getMinutes()
    const roundedMins = Math.round(mins / 15) * 15
    
    let finalHour = hour
    let finalMin = '00'
    if (roundedMins === 60) {
      const rolledHour = (parsedDate.getHours() + 1) % 24
      finalHour = String(rolledHour).padStart(2, '0')
      finalMin = '00'
    } else {
      finalMin = String(roundedMins).padStart(2, '0')
    }

    return {
      date: `${year}-${month}-${day}`,
      hour: finalHour,
      minute: finalMin
    }
  }

  // Use state. If controlled, synchronize with prop.
  const activeValue = value !== undefined ? value : defaultValue
  const initial = parseDateTime(activeValue)

  const [date, setDate] = useState(initial.date)
  const [hour, setHour] = useState(initial.hour)
  const [minute, setMinute] = useState(initial.minute)

  // Sync internal state when external value/defaultValue changes
  useEffect(() => {
    const updated = parseDateTime(activeValue)
    setDate(updated.date)
    setHour(updated.hour)
    setMinute(updated.minute)
  }, [activeValue])

  // Trigger change handler
  const handlePartChange = (newDate: string, newHour: string, newMinute: string) => {
    setDate(newDate)
    setHour(newHour)
    setMinute(newMinute)
    
    const combined = newDate ? `${newDate}T${newHour}:${newMinute}` : ''
    if (onChange) {
      onChange(combined)
    }
  }

  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))
  const minutes = ['00', '15', '30', '45']

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', width: '100%' }}>
      {name && <input type="hidden" name={name} value={date ? `${date}T${hour}:${minute}` : ''} />}
      
      <div style={{ display: 'flex', gap: '0.5rem', width: '100%' }}>
        {/* Date Input */}
        <input
          type="date"
          value={date}
          onChange={(e) => handlePartChange(e.target.value, hour, minute)}
          required={required}
          disabled={disabled}
          style={{
            flex: 2,
            padding: '0.6rem 0.75rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-main)',
            color: 'var(--text-main)',
            fontSize: '0.95rem',
            minWidth: 0
          }}
        />

        {/* Hour Dropdown */}
        <select
          value={hour}
          onChange={(e) => handlePartChange(date, e.target.value, minute)}
          disabled={disabled || !date}
          style={{
            flex: 1.2,
            padding: '0.6rem 0.75rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-main)',
            color: 'var(--text-main)',
            fontSize: '0.95rem',
            cursor: date ? 'pointer' : 'not-allowed',
            opacity: date ? 1 : 0.6,
            minWidth: 0
          }}
        >
          {hours.map((h) => {
            const numericH = parseInt(h, 10)
            const ampm = numericH >= 12 ? 'PM' : 'AM'
            const displayH = numericH % 12 === 0 ? 12 : numericH % 12
            const label = `${displayH} ${ampm}`
            return (
              <option key={h} value={h}>
                {label}
              </option>
            )
          })}
        </select>

        {/* Minute Dropdown */}
        <select
          value={minute}
          onChange={(e) => handlePartChange(date, hour, e.target.value)}
          disabled={disabled || !date}
          style={{
            flex: 1,
            padding: '0.6rem 0.75rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-main)',
            color: 'var(--text-main)',
            fontSize: '0.95rem',
            cursor: date ? 'pointer' : 'not-allowed',
            opacity: date ? 1 : 0.6,
            minWidth: 0
          }}
        >
          {minutes.map((m) => (
            <option key={m} value={m}>
              :{m}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
